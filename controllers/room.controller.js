const { v4: uuidv4 } = require("uuid");
const roomModel = require("../models/room.model");
const { uploadFileToS3 } = require("../services/file.service");

const ROOM_TYPES = ["Standard", "Deluxe", "Suite"];
const ROOM_STATUSES = ["Available", "Occupied", "Maintenance"];

function buildRedirect(type, message) {
  return `/rooms?${type}=${encodeURIComponent(message)}`;
}

function countAvailableByType(rooms) {
  const result = {
    Standard: 0,
    Deluxe: 0,
    Suite: 0,
  };

  rooms.forEach((room) => {
    if (room.status === "Available" && result.hasOwnProperty(room.roomType)) {
      result[room.roomType]++;
    }
  });

  return result;
}

async function getRoomList(req, res) {
  try {
    const keyword = (req.query.keyword || "").trim().toLowerCase();
    const roomType = (req.query.roomType || "").trim();
    const status = (req.query.status || "").trim();
    const error = req.query.error || "";
    const success = req.query.success || "";

    const allRooms = await roomModel.getAllRooms();

    const statsAvailable = countAvailableByType(allRooms);

    let filteredRooms = [...allRooms];

    if (keyword) {
      filteredRooms = filteredRooms.filter((room) =>
        (room.roomName || "").toLowerCase().includes(keyword)
      );
    }

    if (roomType) {
      filteredRooms = filteredRooms.filter((room) => room.roomType === roomType);
    }

    if (status) {
      filteredRooms = filteredRooms.filter((room) => room.status === status);
    }

    filteredRooms = filteredRooms.map((room) => ({
      ...room,
      revenue3Nights: Number(room.pricePerNight || 0) * 3,
    }));

    res.render("index", {
      rooms: filteredRooms,
      statsAvailable,
      filters: {
        keyword: req.query.keyword || "",
        roomType,
        status,
      },
      roomTypes: ROOM_TYPES,
      roomStatuses: ROOM_STATUSES,
      error,
      success,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi tải danh sách phòng");
  }
}

async function createRoom(req, res) {
  try {
    const { roomName, roomType, pricePerNight, capacity, status } = req.body;

    if (!roomName || !roomName.trim()) {
      return res.redirect(buildRedirect("error", "roomName không được để trống"));
    }

    if (!ROOM_TYPES.includes(roomType)) {
      return res.redirect(buildRedirect("error", "roomType không hợp lệ"));
    }

    if (Number(pricePerNight) <= 0) {
      return res.redirect(buildRedirect("error", "pricePerNight phải lớn hơn 0"));
    }

    if (Number(capacity) < 1 || Number(capacity) > 10) {
      return res.redirect(buildRedirect("error", "capacity phải từ 1 đến 10"));
    }

    if (!ROOM_STATUSES.includes(status)) {
      return res.redirect(buildRedirect("error", "status không hợp lệ"));
    }

    if (!req.file) {
      return res.redirect(buildRedirect("error", "Vui lòng chọn ảnh phòng"));
    }

    const imageUrl = await uploadFileToS3(req.file, "rooms");

    const roomData = {
      roomId: uuidv4(),
      roomName: roomName.trim(),
      roomType,
      pricePerNight: Number(pricePerNight),
      capacity: Number(capacity),
      status,
      imageUrl,
      createdAt: new Date().toISOString(),
    };

    await roomModel.createRoom(roomData);

    res.redirect(buildRedirect("success", "Thêm phòng thành công"));
  } catch (err) {
    console.error(err);
    res.redirect(buildRedirect("error", "Lỗi thêm phòng"));
  }
}

async function getEditRoomPage(req, res) {
  try {
    const roomId = req.params.id;
    const room = await roomModel.getRoomById(roomId);

    if (!room) {
      return res.status(404).send("Không tìm thấy phòng");
    }

    res.render("edit", {
      room,
      roomStatuses: ROOM_STATUSES,
      error: req.query.error || "",
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi tải trang cập nhật");
  }
}

async function updateRoom(req, res) {
  try {
    const roomId = req.params.id;
    const { pricePerNight, capacity, status } = req.body;

    const existingRoom = await roomModel.getRoomById(roomId);

    if (!existingRoom) {
      return res.redirect(buildRedirect("error", "Không tìm thấy phòng để cập nhật"));
    }

    if (Number(pricePerNight) <= 0) {
      return res.redirect(buildRedirect("error", "pricePerNight phải lớn hơn 0"));
    }

    if (Number(capacity) < 1 || Number(capacity) > 10) {
      return res.redirect(buildRedirect("error", "capacity phải từ 1 đến 10"));
    }

    if (!ROOM_STATUSES.includes(status)) {
      return res.redirect(buildRedirect("error", "status không hợp lệ"));
    }

    let imageUrl = existingRoom.imageUrl;

    if (req.file) {
      imageUrl = await uploadFileToS3(req.file, "rooms");
    }

    const updateData = {
      pricePerNight: Number(pricePerNight),
      capacity: Number(capacity),
      status,
      imageUrl,
    };

    await roomModel.updateRoom(roomId, updateData);

    res.redirect(buildRedirect("success", "Cập nhật phòng thành công"));
  } catch (err) {
    console.error(err);
    res.redirect(buildRedirect("error", "Lỗi cập nhật phòng"));
  }
}

async function deleteRoom(req, res) {
  try {
    const roomId = req.params.id;
    await roomModel.deleteRoom(roomId);
    res.redirect(buildRedirect("success", "Xóa phòng thành công"));
  } catch (err) {
    console.error(err);
    res.redirect(buildRedirect("error", "Lỗi xóa phòng"));
  }
}

module.exports = {
  getRoomList,
  createRoom,
  getEditRoomPage,
  updateRoom,
  deleteRoom,
};