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
 arrow:'M9 5l7 7-7 7',
 lock:'M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4m-4 4v2',
 trophy:'M6 3h12v5c0 8-12 8-12 0zM6 5H2q0 7 5 6m11-6h4q0 7-5 6m-5 3v6m-4 1h8',
 coffee:'M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2',
 citrus:'M21.66 17.67a1.08 1.08 0 0 1-.04 1.6A12 12 0 0 1 4.73 2.38a1.1 1.1 0 0 1 1.61-.04zM19.65 15.66A8 8 0 0 1 8.35 4.34M14 10l-5.5 5.5M14 17.85V10H6.15',
 cloud:'M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z',
 alert:'m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01',
 ice:'M2 12h20M12 2v20M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4',
 sparkles:'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0zM20 3v4M22 5h-4M4 17v2M5 18H3',
 boba:'m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8M5 8h14M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0M12 8l1-6h2',
 honey:'M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05zM12.56 14.1A6.6 6.6 0 0 0 15 19a4 4 0 0 0 4-4c0-1.1-.55-2.15-1.6-3.05L15 9.8l-2.44 2.15',
 bag:'M6 8h12a2 2 0 0 1 2 2v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-8a2 2 0 0 1 2-2zM9 8V6a3 3 0 0 1 6 0v2M4 13h16M10 13v2h4v-2'
}
export const coin='<svg aria-hidden="true" class="coinIc" width="18" height="18" viewBox="0 0 24 24" style="vertical-align:-3px;margin-right:3px;flex-shrink:0"><circle cx="12" cy="12" r="10.5" fill="#f7b731" stroke="#4a302a" stroke-width="2.2"/><circle cx="12" cy="12" r="7.2" fill="#ffe066" stroke="#b87719" stroke-width="1.4"/><path d="M12 7.2l1.4 3.1 3.4.3-2.6 2.2.8 3.3-3-1.8-3 1.8.8-3.3-2.6-2.2 3.4-.3z" fill="#c97b12"/><path d="M7.5 6.8a6 6 0 0 1 6-1.9" stroke="#fff8d6" stroke-width="1.7" stroke-linecap="round" fill="none"/></svg>'
export const icon=(k,s=23)=>'<svg aria-hidden="true" class="ic" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
export const logo='<img src="remi-kucing.png" alt="Remi Kucing" decoding="async">'

