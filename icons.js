const paths = {
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  moon: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
  sliders: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-2',
  redo: 'M15 5l5 5-5 5m5-5H10a6 6 0 0 0 0 12h2',
  shuffle: 'M3 6h2c6 0 8 12 14 12h2m-4-4 4 4-4 4M3 18h2q2 0 4-3m6-7q1-2 4-2h2m-4-4 4 4-4 4',
  code: 'm7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
  type: 'M4 8V5h16v3m-8-3v14m-4 0h8',
  image: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm-2 14 5-5 4 4 4-4 5 5M15 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  shapes: 'M10 15a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm4-4h8v9h-8zM7 8l5-7 5 7z',
  section: 'M3 4h18v16H3zM3 9h18M10 9v11',
  eye: 'M2 12Q12-4 22 12 12 28 2 12Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  hidden: 'm3 3 18 18M10 5q7-1 12 7l-3 4M6 6l-4 6q6 9 14 6',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6',
  minus: 'M5 12h14', plus: 'M5 12h14m-7-7v14',
  edit: 'm4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5',
  reset: 'M4 11a8 8 0 1 1 1 6M4 4v7h7',
  check: 'm4 12 5 5L20 6',
  close: 'M6 6l12 12M18 6 6 18',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  upload: 'M12 16V3m-6 6 6-6 6 6M3 16v5h18v-5',
  play: 'm6 4 13 8-13 8z',
  pause: 'M8 5v14m8-14v14'
}
export function icon(name) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
