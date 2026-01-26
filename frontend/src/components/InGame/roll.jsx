
const ROLE_MAP = {
    1: {
        name: '외계인',
        image: new URL('../../assets/1.webp', import.meta.url).href,
        win: '외계인의 수가 인간의 수와 같아지는 순간, 우주선은 외계인의 것이 된다.',
        ability: '매일 밤, 인간 1명을 은밀히 제거할 수 있다.',
    },
    2: {
        name: '외계인',
        image: new URL('../../assets/2.webp', import.meta.url).href,
        win: '외계인의 수가 인간의 수와 같아지는 순간, 우주선은 외계인의 것이 된다.',
        ability: '매일 밤, 인간 1명을 은밀히 제거할 수 있다.',
    },
    3: {
        name: '연구원',
        image: new URL('../../assets/3.webp', import.meta.url).href,
        win: '모든 외계인을 제거하고 살아남아 우주선을 지켜라.',
        ability: '특별한 능력은 없지만, 토론과 추리로 게임의 흐름을 바꿀 수 있다.',
    },
    4: {
        name: '연구원',
        image: new URL('../../assets/4.webp', import.meta.url).href,
        win: '모든 외계인을 제거하고 살아남아 우주선을 지켜라.',
        ability: '특별한 능력은 없지만, 토론과 추리로 게임의 흐름을 바꿀 수 있다.',
    },
    5: {
        name: '연구원',
        image: new URL('../../assets/5.webp', import.meta.url).href,
        win: '모든 외계인을 제거하고 살아남아 우주선을 지켜라.',
        ability: '특별한 능력은 없지만, 토론과 추리로 게임의 흐름을 바꿀 수 있다.',
    },
    6: {
        name: '밀항자',
        image: new URL('../../assets/6.webp', import.meta.url).href,
        win: '모든 외계인이 제거되고, 자신이 생존해 있다면 승리한다.',
        ability: '낮 시간에만 단 한 번, 원하는 대상 1명을 즉시 처형할 수 있다.',
    },
    7: {
        name: '시스템 엔지니어',
        image: new URL('../../assets/7.webp', import.meta.url).href,
        win: '인간 진영이 승리할 때까지 생존하라.',
        ability: '매일 밤, 선택한 연구원 1명의 방 보안을 강화해 외계인의 공격을 막는다.',
    },
    8: {
        name: '영상 엔지니어',
        image: new URL('../../assets/8.webp', import.meta.url).href,
        win: '외계인을 모두 밝혀내 인간 진영의 승리를 이끌어라.',
        ability: '매일 밤, 선택한 연구원 1명의 정체를 확인할 수 있다.',
    },
};


export default function SelectProfileModal() {
  const user_role = 6; // 1 ~ 8

    const role = ROLE_MAP[user_role];

    if (!role) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center text-center">
        <div className="relative !w-[507px] h-[601px] bg-[#0c0713e6] border border-[#ff0000] shadow-[inset_0_0_40px_15px_rgba(255,0,0,0.35)] flex flex-col items-center p-[35px]">

            {/* 역할 이름 */}
            <span className="!mt-8 text-white text-[40px] font-medium tracking-wider">
            {role.name}
            </span>

            {/* 이미지 */}
            <div className="
                !w-[180px] !h-[260px]
                flex items-center justify-center
                ">
                <img
                    src={role.image}
                    alt={role.name}
                    className="!w-full !h-full object-contain"
                />
            </div>

            {/* 설명 영역 */}
            <div className="!mt-3 flex flex-col gap-6 !px-8 text-white">

            {/* 승리 조건 */}
            <div className="flex flex-col gap-2">
                <span className="text-[25px] font-semibold tracking-wide">
                [승리 조건]
                </span>
                <span className="text-[15px] leading-relaxed opacity-90">
                {role.win}
                </span>
            </div>

            {/* 능력 */}
            <div className="flex flex-col gap-2">
                <span className="text-[25px] font-semibold tracking-wide">
                [능력]
                </span>
                <span className="text-[15px] leading-relaxed opacity-90">
                {role.ability}
                </span>
            </div>

            </div>
        </div>
        </div>
    );
}
