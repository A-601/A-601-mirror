// src/components/InGame/controlBtn.jsx
import { memo } from 'react'
import { ScrollText, User } from 'lucide-react'

const BUTTON_STYLES = {
    primary: { background: '#ad8283', border: '2px solid #870D0F' },
    secondary: { background: '#870D0F', border: '2px solid #870D0F' },
    }

    const ControlButton = memo(function ControlButton({
    label,
    icon: Icon,
    variant = 'primary',
    onClick,
    disabled = false,
    }) {
    const style = BUTTON_STYLES[variant] || BUTTON_STYLES.primary

    return (
        <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 24px',
            ...style,
            borderRadius: 12,
            color: '#fff',
            fontSize: 18,
            fontWeight: 600,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
        }}
        >
        {Icon && <Icon size={22} />}
        {label}
        </button>
    )
    })

    ControlButton.displayName = 'ControlButton'

    const ControlBtn = memo(function ControlBtn({ onOpenRule, onOpenRole, className = '' }) {
    return (
        <div
        className={`
            relative z-10
            w-[350px] h-[70px]
            !mx-auto
            border border-[#ff0000]
            rounded-[18px]
            shadow-[inset_0_0_40px_1px_rgba(255,0,0,0.35)]
            flex items-center justify-center
            ${className}
        `}
        >
        <div
            style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 16,
            width: '100%',
            }}
        >
            <ControlButton label="롤" icon={ScrollText} variant="secondary" onClick={onOpenRule} />
            <ControlButton label="내 역할" icon={User} variant="primary" onClick={onOpenRole} />
        </div>
        </div>
    )
})

ControlBtn.displayName = 'ControlBtn'
export default ControlBtn
