import logo24 from '../../assets/icons/logo-24.svg'
import logo20 from '../../assets/icons/logo-20.svg'
import plusWhite from '../../assets/icons/plus-white.svg'
import plusMuted from '../../assets/icons/plus-muted.svg'
import upload from '../../assets/icons/upload.svg'
import closeA from '../../assets/icons/close-a.svg'
import closeB from '../../assets/icons/close-b.svg'
import './Icon.css'

export type IconName = 'logo-24' | 'logo-20' | 'plus-white' | 'plus-muted' | 'upload' | 'close' | 'search'

const SRC: Record<Exclude<IconName, 'close' | 'search'>, { src: string; size: number }> = {
  'logo-24': { src: logo24, size: 24 },
  'logo-20': { src: logo20, size: 20 },
  'plus-white': { src: plusWhite, size: 18 },
  'plus-muted': { src: plusMuted, size: 16 },
  upload: { src: upload, size: 24 },
}

export default function Icon({ name }: { name: IconName }) {
  if (name === 'close') {
    // Two strokes inset 25% inside a 20px box, as laid out in Figma.
    return (
      <span className="ui-icon ui-icon-close" aria-hidden="true">
        <span className="ui-icon-stroke"><img alt="" src={closeA} /></span>
        <span className="ui-icon-stroke"><img alt="" src={closeB} /></span>
      </span>
    )
  }
  if (name === 'search') {
    // Not in the Figma file; drawn to match the 1.33px muted-stroke icon style.
    return (
      <svg className="ui-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"
        stroke="var(--color-text-muted)" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="7.33333" cy="7.33333" r="4.66667" />
        <path d="M14 14L10.6667 10.6667" />
      </svg>
    )
  }
  const { src, size } = SRC[name]
  return (
    <span className="ui-icon" style={{ width: size, height: size }} aria-hidden="true">
      <img alt="" src={src} />
    </span>
  )
}
