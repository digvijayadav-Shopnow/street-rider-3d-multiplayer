// Lightweight Socket.IO room server for Street Rider 3D.
// Install: npm install
// Run: npm start
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors({ origin: "*" }));
app.get("/", (_req, res) => res.json({ status: "Street Rider server online" }));
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  transports: ["websocket", "polling"]
});

const players = new Map();
io.on("connection", socket => {
  socket.on("joinRace", payload => {
    const name = String(payload?.name || "Rider").replace(/[<>]/g, "").slice(0, 16);
    const room = String(payload?.room || "OPEN-RACE").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "OPEN-RACE";
    socket.join(room);
    players.set(socket.id, { id: socket.id, name, room, x: 0, z: 0, rot: 0, speed: 0, distance: 0 });
    socket.data.room = room;
    io.to(room).emit("raceState", roomPlayers(room));
  });

  socket.on("playerUpdate", update => {
    const p = players.get(socket.id);
    if (!p || !update || typeof update !== "object") return;
    p.x = clamp(Number(update.x) || 0, -5.7, 5.7);
    p.z = clamp(Number(update.z) || 0, -30, 30);
    p.rot = clamp(Number(update.rot) || 0, -1, 1);
    p.speed = clamp(Number(update.speed) || 0, 0, 70);
    p.distance = Math.max(p.distance, clamp(Number(update.distance) || 0, 0, 1e9));
    io.to(p.room).emit("raceState", roomPlayers(p.room));
  });

  socket.on("disconnect", () => {
    const p = players.get(socket.id);
    if (p) {
      const room = p.room;
      players.delete(socket.id);
      io.to(room).emit("raceState", roomPlayers(room));
    }
  });
});
function roomPlayers(room) {
  return [...players.values()].filter(p => p.room === room).map(p => ({...p}));
}
function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Street Rider multiplayer server listening on ${port}`));
