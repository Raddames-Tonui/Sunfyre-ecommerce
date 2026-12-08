import { useMemo } from 'react'
import { selectableZones } from '@/time/zones'

interface Props {
    id?: string
    value: string
    onChange: (zone: string) => void
    disabled?: boolean
}

/** Groups "Africa/Nairobi" under "Africa", so a long list is easy to scan. */
function groupByRegion(zones: string[]): [string, string[]][] {
    const groups = new Map<string, string[]>()
    for (const zone of zones) {
        const region = zone.split('/')[0]
        groups.set(region, [...(groups.get(region) ?? []), zone])
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))
}

/** A native select of every zone the server accepts. Typing a letter jumps to it, as in any select. */
export function ZonePicker({ id, value, onChange, disabled }: Props) {
    const groups = useMemo(() => {
        const zones = selectableZones()
        // Always offer the current value, even a zone the list does not carry (for example "UTC").
        return groupByRegion(zones.includes(value) ? zones : [value, ...zones])
    }, [value])

    return (
        <select
            id={id}
            className="profile-input"
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
        >
            {groups.map(([region, zones]) => (
                <optgroup key={region} label={region}>
                    {zones.map((zone) => (
                        <option key={zone} value={zone}>
                            {zone.replace(/_/g, ' ')}
                        </option>
                    ))}
                </optgroup>
            ))}
        </select>
    )
}
