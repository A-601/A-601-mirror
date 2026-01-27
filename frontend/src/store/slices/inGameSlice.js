// src/store/slices/inGameSlice.js
const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)]

const ROLES = ['ALIEN', 'HUMAN', 'SYSTEM_ENGINEER', 'VIDEO_ENGINEER', 'PIRATE']

const ROLE_VARIANTS = {
  ALIEN: [1, 2],
  HUMAN: [3, 4, 5],
  PIRATE: [6],
  SYSTEM_ENGINEER: [7],
  VIDEO_ENGINEER: [8],
}

export const createInGameSlice = (set, get) => ({
  // ✅ stage 제거 (lobbySlice.currentStage만 사용)

  // 역할 이미지 variant 고정값만 보관
  roleVariant: null,

  // 모달 UI
  isRuleModalOpen: false,
  isMyRoleModalOpen: false,

  // ✅ role이 결정될 때 variant만 세팅해주는 액션
  setRoleVariantByRole: (role) => {
    const r = String(role ?? '').trim().toUpperCase()
    if (!ROLES.includes(r)) return

    const variants = ROLE_VARIANTS[r] ?? []
    const variant = variants.length ? pickRandom(variants) : null
    set({ roleVariant: variant })
  },

  openRuleModal: () => set({ isRuleModalOpen: true }),
  closeRuleModal: () => set({ isRuleModalOpen: false }),

  openMyRoleModal: () => set({ isMyRoleModalOpen: true }),
  closeMyRoleModal: () => set({ isMyRoleModalOpen: false }),

  resetInGameUi: () =>
    set({
      roleVariant: null,
      isRuleModalOpen: false,
      isMyRoleModalOpen: false,
    }),
})
