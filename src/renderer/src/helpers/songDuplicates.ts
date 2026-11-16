import type { Song } from '../types'
import { norm } from './text'

type Candidate = Pick<Song, 'title' | 'songbooks'>

const numbered = (s: Candidate) => s.songbooks.filter((b) => b.number).map((b) => `${norm(b.book)}#${b.number}`)

// Same normalized title; when both carry hymnal numbers they must share a book+number.
export function findDuplicate(songs: Song[], candidate: Candidate): Song | undefined {
  const title = norm(candidate.title)
  const refs = numbered(candidate)
  return songs.find((s) => {
    if (norm(s.title) !== title) return false
    const theirs = numbered(s)
    return !refs.length || !theirs.length || refs.some((r) => theirs.includes(r))
  })
}
