const {
  ScanCommand,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
} = require("@aws-sdk/lib-dynamodb");
const { docClient } = require("../utils/aws-helper");

const TABLE_NAME = process.env.TABLE_NAME;

async function getAllRooms() {
  const command = new ScanCommand({
    TableName: TABLE_NAME,
  });

  const result = await docClient.send(command);
  return result.Items || [];
}

async function getRoomById(roomId) {
  const command = new GetCommand({
    TableName: TABLE_NAME,
    Key: { roomId },
  });

  const result = await docClient.send(command);
  return result.Item || null;
}

async function createRoom(roomData) {
  const command = new PutCommand({
    TableName: TABLE_NAME,
    Item: roomData,
  });

  await docClient.send(command);
  return roomData;
}

async function updateRoom(roomId, updateData) {
  const entries = Object.entries(updateData);

  if (!entries.length) return null;

  const updateExpressions = [];
  const ExpressionAttributeNames = {};
  const ExpressionAttributeValues = {};

  entries.forEach(([key, value]) => {
    updateExpressions.push(`#${key} = :${key}`);
    ExpressionAttributeNames[`#${key}`] = key;
    ExpressionAttributeValues[`:${key}`] = value;
  });

  const command = new UpdateCommand({
    TableName: TABLE_NAME,
    Key: { roomId },
    UpdateExpression: `SET ${updateExpressions.join(", ")}`,
    ExpressionAttributeNames,
    ExpressionAttributeValues,
    ReturnValues: "ALL_NEW",
  });

  const result = await docClient.send(command);
  return result.Attributes;
}

async function deleteRoom(roomId) {
  const command = new DeleteCommand({
    TableName: TABLE_NAME,
    Key: { roomId },
  });

  await docClient.send(command);
  return true;
}

module.exports = {
  getAllRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
};