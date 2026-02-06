// src/components/common/TargetCursor.jsx
import { useEffect, useRef, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'
import './TargetCursor.css'

const TargetCursor = ({
    targetSelector = '.cursor-target',
    spinDuration = 2,
    hideDefaultCursor = true,
    hoverDuration = 0.2,
    parallaxOn = true,
    forceEnable = false,
    disableOnTouch = true,
    }) => {
    const cursorRef = useRef(null)
    const cornersRef = useRef(null)
    const spinTl = useRef(null)
    const dotRef = useRef(null)

    const targetCornerPositionsRef = useRef(null)
    const activeStrengthRef = useRef(0)
    const tickerFnRef = useRef(null)

    const setX = useRef(null)
    const setY = useRef(null)

    const device = useMemo(() => {
        const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
        const ua = String(navigator.userAgent || '').toLowerCase()
        const isMobileUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua)
        const smallScreen = window.innerWidth <= 768
        return { isMobileLike: isMobileUA || (hasTouch && smallScreen) }
    }, [])

    const shouldDisable = useMemo(() => {
        if (forceEnable) return false
        if (!disableOnTouch) return false
        return device.isMobileLike
    }, [forceEnable, disableOnTouch, device.isMobileLike])

    const constants = useMemo(() => ({ borderWidth: 3, cornerSize: 12 }), [])

    const moveCursor = useCallback((x, y) => {
        if (!cursorRef.current || !setX.current || !setY.current) return
        setX.current(x)
        setY.current(y)
    }, [])

    useEffect(() => {
        if (shouldDisable) return
        if (!cursorRef.current) return

        const originalCursor = document.body.style.cursor
        if (hideDefaultCursor) document.body.style.cursor = 'none'

        const cursor = cursorRef.current
        cornersRef.current = cursor.querySelectorAll('.target-cursor-corner')

        gsap.set(cursor, { x: window.innerWidth / 2, y: window.innerHeight / 2, rotation: 0 })
        setX.current = gsap.quickSetter(cursor, 'x', 'px')
        setY.current = gsap.quickSetter(cursor, 'y', 'px')

        // spinning
        spinTl.current?.kill()
        spinTl.current = gsap.timeline({ repeat: -1 }).to(cursor, {
        rotation: '+=360',
        duration: spinDuration,
        ease: 'none',
        })

        let activeTarget = null
        let currentLeaveHandler = null
        let resumeTimeout = null

        const cleanupTarget = (target) => {
        if (currentLeaveHandler) target.removeEventListener('mouseleave', currentLeaveHandler)
        currentLeaveHandler = null
        }

        const tickerFn = () => {
        if (!targetCornerPositionsRef.current || !cursorRef.current || !cornersRef.current) return
        const strength = activeStrengthRef.current
        if (strength === 0) return

        const cursorX = gsap.getProperty(cursorRef.current, 'x')
        const cursorY = gsap.getProperty(cursorRef.current, 'y')

        const corners = Array.from(cornersRef.current)
        corners.forEach((corner, i) => {
            const currentX = gsap.getProperty(corner, 'x')
            const currentY = gsap.getProperty(corner, 'y')

            const targetX = targetCornerPositionsRef.current[i].x - cursorX
            const targetY = targetCornerPositionsRef.current[i].y - cursorY

            const finalX = currentX + (targetX - currentX) * strength
            const finalY = currentY + (targetY - currentY) * strength

            const duration = strength >= 0.99 ? (parallaxOn ? 0.2 : 0) : 0.05

            gsap.to(corner, {
            x: finalX,
            y: finalY,
            duration,
            ease: duration === 0 ? 'none' : 'power1.out',
            overwrite: 'auto',
            })
        })
        }
        tickerFnRef.current = tickerFn

        const moveHandler = (e) => moveCursor(e.clientX, e.clientY)
        window.addEventListener('pointermove', moveHandler)

        const enterHandler = (e) => {
        const directTarget = e.target
        const allTargets = []
        let current = directTarget

        while (current && current !== document.body) {
            if (current.matches?.(targetSelector)) allTargets.push(current)
            current = current.parentElement
        }

        const target = allTargets[0] || null
        if (!target || !cursorRef.current || !cornersRef.current) return
        if (activeTarget === target) return

        if (activeTarget) cleanupTarget(activeTarget)
        if (resumeTimeout) {
            clearTimeout(resumeTimeout)
            resumeTimeout = null
        }

        activeTarget = target
        const corners = Array.from(cornersRef.current)
        corners.forEach((corner) => gsap.killTweensOf(corner))

        gsap.killTweensOf(cursorRef.current, 'rotation')
        spinTl.current?.pause()
        gsap.set(cursorRef.current, { rotation: 0 })

        const rect = target.getBoundingClientRect()
        const { borderWidth, cornerSize } = constants

        targetCornerPositionsRef.current = [
            { x: rect.left - borderWidth, y: rect.top - borderWidth },
            { x: rect.right + borderWidth - cornerSize, y: rect.top - borderWidth },
            { x: rect.right + borderWidth - cornerSize, y: rect.bottom + borderWidth - cornerSize },
            { x: rect.left - borderWidth, y: rect.bottom + borderWidth - cornerSize },
        ]

        gsap.ticker.add(tickerFnRef.current)

        gsap.to(activeStrengthRef, { current: 1, duration: hoverDuration, ease: 'power2.out' })

        const cursorX = gsap.getProperty(cursorRef.current, 'x')
        const cursorY = gsap.getProperty(cursorRef.current, 'y')

        corners.forEach((corner, i) => {
            gsap.to(corner, {
            x: targetCornerPositionsRef.current[i].x - cursorX,
            y: targetCornerPositionsRef.current[i].y - cursorY,
            duration: 0.2,
            ease: 'power2.out',
            })
        })

        const leaveHandler = () => {
            gsap.ticker.remove(tickerFnRef.current)

            targetCornerPositionsRef.current = null
            gsap.set(activeStrengthRef, { current: 0, overwrite: true })
            activeTarget = null

            if (cornersRef.current) {
            const corners = Array.from(cornersRef.current)
            gsap.killTweensOf(corners)
            const { cornerSize } = constants
            const positions = [
                { x: -cornerSize * 1.5, y: -cornerSize * 1.5 },
                { x: cornerSize * 0.5, y: -cornerSize * 1.5 },
                { x: cornerSize * 0.5, y: cornerSize * 0.5 },
                { x: -cornerSize * 1.5, y: cornerSize * 0.5 },
            ]
            const tl = gsap.timeline()
            corners.forEach((corner, index) => {
                tl.to(corner, { x: positions[index].x, y: positions[index].y, duration: 0.3, ease: 'power3.out' }, 0)
            })
            }

            resumeTimeout = setTimeout(() => {
            if (!activeTarget && cursorRef.current) {
                const currentRotation = gsap.getProperty(cursorRef.current, 'rotation')
                const normalizedRotation = currentRotation % 360

                spinTl.current?.kill()
                spinTl.current = gsap.timeline({ repeat: -1 }).to(cursorRef.current, {
                rotation: '+=360',
                duration: spinDuration,
                ease: 'none',
                })

                gsap.to(cursorRef.current, {
                rotation: normalizedRotation + 360,
                duration: spinDuration * (1 - normalizedRotation / 360),
                ease: 'none',
                onComplete: () => spinTl.current?.restart(),
                })
            }
            resumeTimeout = null
            }, 50)

            cleanupTarget(target)
        }

        currentLeaveHandler = leaveHandler
        target.addEventListener('mouseleave', leaveHandler)
        }

        window.addEventListener('pointerover', enterHandler, { passive: true })

        return () => {
        if (tickerFnRef.current) gsap.ticker.remove(tickerFnRef.current)

        window.removeEventListener('pointermove', moveHandler)
        window.removeEventListener('pointerover', enterHandler)

        spinTl.current?.kill()
        document.body.style.cursor = originalCursor

        targetCornerPositionsRef.current = null
        activeStrengthRef.current = 0

        if (activeTarget) cleanupTarget(activeTarget)
        }
    }, [shouldDisable, hideDefaultCursor, targetSelector, spinDuration, hoverDuration, parallaxOn, moveCursor, constants])

    if (shouldDisable) return null

    return createPortal(
        <div ref={cursorRef} className="target-cursor-wrapper">
        <div ref={dotRef} className="target-cursor-dot" />
        <div className="target-cursor-corner corner-tl" />
        <div className="target-cursor-corner corner-tr" />
        <div className="target-cursor-corner corner-br" />
        <div className="target-cursor-corner corner-bl" />
        </div>,
        document.body
    )
}

export default TargetCursor
