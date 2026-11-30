import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'

const slides = [
  ['campus', 'Rajabai Clock Tower, Mumbai', '50% 40%'],
  ['library', 'A study group at the library', '50% 48%'],
  ['graduation', 'Graduates on the university steps', '50% 50%'],
  ['research', 'A science lesson at the microscope', '50% 45%'],
  ['classroom', 'Students in an Indian classroom', '50% 46%'],
  ['student-life', 'Students comparing notes on campus', '50% 45%'],
]

export default function HeroCarousel() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const [reduced, setReduced] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [resume, setResume] = useState(false)
  const touchX = useRef<number | null>(null)
  const manualPause = paused || (reduced && !resume)
  const running = !manualPause && !focus && !hover && !hidden
  const move = (by: number) => setIndex(i => (i + by + slides.length) % slides.length)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => { setReduced(media.matches); setResume(false) }
    const visibility = () => setHidden(document.hidden)
    media.addEventListener('change', motion)
    document.addEventListener('visibilitychange', visibility)
    return () => { media.removeEventListener('change', motion); document.removeEventListener('visibilitychange', visibility) }
  }, [])
  useEffect(() => {
    if (!running) return
    const id = window.setTimeout(() => move(1), 5000)
    return () => clearTimeout(id)
  }, [index, running])
  return <section aria-label="Campus photographs" aria-roledescription="carousel" className="hero-gallery"
    onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
    onFocus={() => setFocus(true)} onBlur={e => setFocus(e.currentTarget.contains(e.relatedTarget))}
    onTouchStart={e => {touchX.current = e.touches[0].clientX}}
    onTouchEnd={e => {const delta = e.changedTouches[0].clientX - (touchX.current ?? e.changedTouches[0].clientX); if(Math.abs(delta)>45) move(delta<0?1:-1); touchX.current=null}}
    onKeyDown={e => {if (e.key==='ArrowLeft'||e.key==='ArrowRight') {e.preventDefault(); move(e.key==='ArrowLeft'?-1:1)}}}>
    {slides.map(([id, caption, position], i) => <img key={id} src={'/images/hero/'+id+(id==='student-life'?'.webp':'.jpeg')} alt={i===index?caption:''}
      aria-hidden={i!==index} className={i===index?'shown':''} fetchPriority={i===0?'high':'low'} loading={i<2?'eager':'lazy'}
      style={{objectPosition:position}} onError={e=>{if(!e.currentTarget.src.endsWith('/campus.jpg')) e.currentTarget.src='/campus.jpg'}}/>)}
    <div className="gallery-tools"><button aria-label="Previous photograph" onClick={()=>move(-1)}><ChevronLeft/></button>
      {slides.map(([id,label],i)=><button className="gallery-dot" key={id} aria-label={'Show '+label} aria-pressed={index===i} onClick={()=>setIndex(i)}/>)}
      <button aria-label="Next photograph" onClick={()=>move(1)}><ChevronRight/></button>
      <button aria-label={manualPause?'Resume slideshow':'Pause slideshow'} onClick={()=>{setPaused(!manualPause);setResume(manualPause)}}>{manualPause?<Play/>:<Pause/>}</button></div>
    {running && <span key={index} className="gallery-progress"/>}
  </section>
}

