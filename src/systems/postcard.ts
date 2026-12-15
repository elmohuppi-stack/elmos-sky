// The postcard (Plan 5.10): a photo of a find with its address and date, saved as a picture the player keeps. The
// text lines are plain and testable here; the drawing is in ui/codex.ts. No DOM.

/** the lines under the photo: the name of the find, its address (or a note that there is none), the date */
export function postcardLines(title: string, place: string | undefined, date: string | undefined): string[] {
  return [title.trim() || 'Ein Fund', place ? `Ort: ${place}` : 'ohne Ortsadresse', [date, 'FRONTIER'].filter(Boolean).join('  ·  ')];
}

/** the file name for the saved picture: a plain name with the entry's id, no spaces */
export function postcardFile(id: string): string {
  return `postkarte-${id.replace(/[^a-zA-Z0-9-]/g, '-')}.png`;
}
