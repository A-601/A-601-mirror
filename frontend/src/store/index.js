// src/store/index.js
import { create } from 'zustand'
import { createRoomSlice } from './slices/roomSlice'

export const useStore = create((...a) => ({
    ...createRoomSlice(...a),
}))

export const useRoomStore = useStore
