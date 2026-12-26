const paths={
 help:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01',
 cards:'M10 6h10v15H10zM7 18l-5-13 10-3 1 2M15 10l2 3-2 3-2-3z',
 play:'M6 4l14 8L6 20z',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
 silent:'M3 9h4l5-5v16l-5-5H3zM16 9l5 6m0-6-5 6',
 map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',
 edit:'M4 16l12-12q1-1 3 1t1 3L8 20l-5 1zM14 6l4 4',
 bot:'M4 7h16v13H4zM12 3v4M9 3h6M8 12v1m8-1v1M10 17h4M1 11v4m22-4v4',
 people:'M2 20a7 7 0 0 1 14 0M9 12a4 4 0 1 1 0-8 4 4 0 1 1 0 8M16 5q6 4 0 7M18 14q4 1 4 6',
 plus:'M4 12h16M12 4v16',
 key:'M10 13l-7 7M6 17l2 2M15 15a6 6 0 1 1 0-12 6 6 0 1 1 0 12',
 chat:'M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-4.5 3.5V17H7a3 3 0 0 1-3-3zM9 10h.01M12 10h.01M15 10h.01',
 arrow:'M9 5l7 7-7 7'
}
export const coin='<svg aria-hidden="true" class="coinIc" width="18" height="18" viewBox="0 0 24 24" style="vertical-align:-3px;margin-right:3px;flex-shrink:0"><circle cx="12" cy="12" r="10.5" fill="#f7b731" stroke="#4a302a" stroke-width="2.2"/><circle cx="12" cy="12" r="7.2" fill="#ffe066" stroke="#b87719" stroke-width="1.4"/><path d="M12 7.2l1.4 3.1 3.4.3-2.6 2.2.8 3.3-3-1.8-3 1.8.8-3.3-2.6-2.2 3.4-.3z" fill="#c97b12"/><path d="M7.5 6.8a6 6 0 0 1 6-1.9" stroke="#fff8d6" stroke-width="1.7" stroke-linecap="round" fill="none"/></svg>'
export const icon=k=>'<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
export const logo='<svg viewBox="0 0 330 86" role="img" aria-label="Remi Kucing"><g stroke="#493027" stroke-width="3" stroke-linejoin="round"><rect x="12" y="16" width="40" height="53" rx="6" fill="#398378" transform="rotate(-18 32 42)"/><rect x="25" y="8" width="40" height="56" rx="6" fill="#fff3cc" transform="rotate(9 44 36)"/><path fill="#df5742" stroke-width="2" d="M44 46C19 26 40 19 45 30C58 21 67 36 44 46Z"/></g><text x="54" y="59" font-weight="900" font-size="43" font-style="italic" font-family="Nunito, sans-serif" stroke="#492d24" stroke-linejoin="round" stroke-width="9" paint-order="stroke" fill="#fff8df">Remi<tspan fill="#ffc553"> Kucing</tspan></text></svg>'

