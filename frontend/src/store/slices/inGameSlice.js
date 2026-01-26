// src/store/slices/inGameSlice.js

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)]

// 화면 단계: 'lobby' | 'role' | 'morning'
const STAGES = ['lobby', 'role', 'morning']

// 역할 enum
const ROLES = ['ALIEN', 'HUMAN', 'SYSTEM_ENGINEER', 'VIDEO_ENGINEER', 'PIRATE']

// 역할별 이미지 variant 풀 (숫자 = n.webp)
const ROLE_VARIANTS = {
    ALIEN: [1, 2],
    HUMAN: [3, 4, 5],
    PIRATE: [6],
    SYSTEM_ENGINEER: [7],
    VIDEO_ENGINEER: [8],
    }

    export const createInGameSlice = (set, get) => ({
    // ========== 상태 ==========
    stage: 'lobby', // 'lobby' | 'role' | 'morning'

    role: null, // 'ALIEN' | 'HUMAN' | 'SYSTEM_ENGINEER' | 'VIDEO_ENGINEER' | 'PIRATE'
    roleVariant: null, // 1~8 (ALIEN/HUMAN 랜덤 결과 고정)

    // 모달 UI (morning에서 사용)
    isRuleModalOpen: false,
    isMyRoleModalOpen: false,

    // ========== 액션 ==========
    setStage: (stage) => {
        const next = String(stage ?? '').trim()
        if (!STAGES.includes(next)) return
        set({ stage: next })
    },

    // ✅ 역할 세팅 시 ALIEN/HUMAN은 랜덤 이미지 variant 고정 저장
    setRole: (role) => {
        const r = String(role ?? '').trim().toUpperCase()
        if (!ROLES.includes(r)) return

        const variants = ROLE_VARIANTS[r] ?? []
        const variant = variants.length ? pickRandom(variants) : null

        set({
        role: r,
        roleVariant: variant,
        })
    },

    openRuleModal: () => set({ isRuleModalOpen: true }),
    closeRuleModal: () => set({ isRuleModalOpen: false }),

    openMyRoleModal: () => set({ isMyRoleModalOpen: true }),
    closeMyRoleModal: () => set({ isMyRoleModalOpen: false }),

    resetInGame: () =>
        set({
        stage: 'lobby',
        role: null,
        roleVariant: null,
        isRuleModalOpen: false,
        isMyRoleModalOpen: false,
        }),
})
