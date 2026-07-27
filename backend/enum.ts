// Numbering is part of the wire format: append new members, never reorder.
export enum MessageType {
  JOIN, //define player
  DELETEGAME,
  PLAYERCHANGE,
  PLAYERREMOVED, //host removed a player from the game
}
