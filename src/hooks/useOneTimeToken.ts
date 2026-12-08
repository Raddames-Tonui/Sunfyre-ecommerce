import { useEffect, useState } from 'react'
import { useRouter } from '@tanstack/react-router'

export function useOneTimeToken(token: string | undefined, cleanPath: string) {
    const router = useRouter()
    const [held] = useState(token)
    useEffect(() => {
        if (token) router.history.replace(cleanPath)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    return held
}