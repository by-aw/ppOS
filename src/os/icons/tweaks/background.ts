export type ParsedBackground =
    | { kind: 'solid'; color: string }
    | { kind: 'linear'; angle: number; from: string; fromStop: number; to: string; toStop: number }
    | { kind: 'raw'; value: string }

const SOLID = /^#[0-9a-fA-F]{3,8}$/
const LINEAR =
    /^linear-gradient\(\s*([+-]?\d*\.?\d+)deg\s*,\s*(#[0-9a-fA-F]{3,8})\s+([+-]?\d*\.?\d+)%\s*,\s*(#[0-9a-fA-F]{3,8})\s+([+-]?\d*\.?\d+)%\s*\)$/i

export function parseBackground(value: string): ParsedBackground {
    const trimmed = value.trim()
    if (SOLID.test(trimmed)) return { kind: 'solid', color: trimmed.toLowerCase() }

    const match = trimmed.match(LINEAR)
    if (!match) return { kind: 'raw', value }

    return {
        kind: 'linear',
        angle: Number(match[1]),
        from: match[2].toLowerCase(),
        fromStop: Number(match[3]),
        to: match[4].toLowerCase(),
        toStop: Number(match[5]),
    }
}

export function gradientAngle(background: string) {
    const parsed = parseBackground(background)
    return parsed.kind === 'linear' ? parsed.angle : undefined
}

export function linkedRotation(background: string, specBackground: string, offset: number) {
    const angle = gradientAngle(background)
    const spec = gradientAngle(specBackground)
    if (angle === undefined || spec === undefined) return offset
    return wrapDegrees(offset + angle - spec)
}

export function wrapDegrees(value: number) {
    const wrapped = ((((value + 180) % 360) + 360) % 360) - 180
    const rounded = Math.round(wrapped * 1000) / 1000
    return Object.is(rounded, -0) ? 0 : rounded
}

export function formatLinear(angle: number, from: string, fromStop: number, to: string, toStop: number) {
    return `linear-gradient(${trim(angle)}deg, ${from} ${trim(fromStop)}%, ${to} ${trim(toStop)}%)`
}

export function applyBackgroundEdit(current: string, before: ParsedBackground, after: ParsedBackground) {
    if (before.kind === 'raw' || after.kind === 'raw') return after.kind === 'raw' ? after.value : current

    const parsed = parseBackground(current)
    if (before.kind === 'linear' && after.kind === 'linear') return editLinear(parsed, before, after)
    if (before.kind === 'solid' && after.kind === 'solid') return editSolid(parsed, before.color, after.color)
    if (before.kind === 'solid' && after.kind === 'linear') return enableGradient(parsed, after)
    if (parsed.kind === 'linear') return parsed.from
    return current
}

function editLinear(parsed: ParsedBackground, before: Extract<ParsedBackground, { kind: 'linear' }>, after: Extract<ParsedBackground, { kind: 'linear' }>) {
    if (parsed.kind !== 'linear') {
        if (parsed.kind === 'solid' && colorChanged(before.from, after.from)) return normalizeColor(after.from)
        return parsed.kind === 'solid' ? parsed.color : parsed.value
    }
    return formatLinear(
        numberChanged(before.angle, after.angle) ? after.angle : parsed.angle,
        colorChanged(before.from, after.from) ? normalizeColor(after.from) : parsed.from,
        numberChanged(before.fromStop, after.fromStop) ? after.fromStop : parsed.fromStop,
        colorChanged(before.to, after.to) ? normalizeColor(after.to) : parsed.to,
        numberChanged(before.toStop, after.toStop) ? after.toStop : parsed.toStop,
    )
}

function editSolid(parsed: ParsedBackground, before: string, after: string) {
    if (!colorChanged(before, after)) return parsed.kind === 'raw' ? parsed.value : currentColor(parsed)
    const color = normalizeColor(after)
    if (parsed.kind === 'linear') return formatLinear(parsed.angle, color, parsed.fromStop, color, parsed.toStop)
    if (parsed.kind === 'solid') return color
    return parsed.value
}

function enableGradient(parsed: ParsedBackground, after: Extract<ParsedBackground, { kind: 'linear' }>) {
    if (parsed.kind === 'linear') return formatLinear(after.angle, parsed.from, after.fromStop, parsed.to, after.toStop)
    if (parsed.kind === 'solid') return formatLinear(after.angle, parsed.color, after.fromStop, parsed.color, after.toStop)
    return parsed.value
}

function currentColor(parsed: ParsedBackground) {
    if (parsed.kind === 'solid') return parsed.color
    if (parsed.kind === 'linear') return formatLinear(parsed.angle, parsed.from, parsed.fromStop, parsed.to, parsed.toStop)
    return parsed.value
}

function numberChanged(before: number, after: number) {
    return Math.round(before * 1000) !== Math.round(after * 1000)
}

function colorChanged(before: string, after: string) {
    return normalizeColor(before) !== normalizeColor(after)
}

function normalizeColor(value: string) {
    return value.trim().toLowerCase()
}

function trim(value: number) {
    const rounded = Math.round(value * 1000) / 1000
    return Object.is(rounded, -0) ? '0' : String(rounded)
}
