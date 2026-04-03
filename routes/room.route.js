const express = require("express");
const router = express.Router();

const roomController = require("../controllers/room.controller");
const upload = require("../middleware/upload");

router.get("/", roomController.getRoomList);
router.post("/", upload.single("image"), roomController.createRoom);
router.get("/:id/edit", roomController.getEditRoomPage);
router.put("/:id", upload.single("image"), roomController.updateRoom);
router.delete("/:id", roomController.deleteRoom);

module.exports = router;