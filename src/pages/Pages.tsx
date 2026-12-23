import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, LoaderCircle, Play } from 'lucide-react';
import { mediaUrl, portfolio, projects } from '../data/content';
import { Reveal } from '../components/Reveal';
import type { Route } from '../lib/routes';
import { BriefBucket } from '../components/BriefBucket';
import type { Project } from '../types';



function NextPage({ href, label }: { href: string; label: string }) {
  return (
    <Reveal className="pg-next">
      <a className="pg-next-link" href={href}>
        <span>{label}</span>
        <ArrowUpRight aria-hidden="true" />
      </a>
    </Reveal>
  );
}

function CtaBlock() {
  return (
    <section className="pg-cta">
      <h2>Have a project<br />in mind?</h2>
      <div className="pg-cta-side">
        <p>Tell me two things about it and a rough budget. Pricing is negotiable — I reply personally.</p>
        <a className="pg-pill pg-pill-dark" href="#/contact">Start a project <ArrowRight size={18} aria-hidden="true" /></a>
      </div>
    </section>
  );
}

function posterOf(p: Project) {
  return p.poster?.startsWith('/posters/') ? mediaUrl(p.poster) : (p.poster || '');
}

function WorkCard({ project, onPlay, featured }: {
  project: Project; onPlay: (p: Project) => void; featured?: boolean;
}) {
  return (
    <Reveal className={featured ? 'pg-work-featured' : undefined}>
      <button type="button" className="pg-card" onClick={() => onPlay(project)}
        aria-label={'Watch ' + project.title}>
        <span className="pg-card-media">
          {posterOf(project) && <img src={posterOf(project)} alt="" loading="lazy" />}
          <span className="pg-card-play"><Play size={22} fill="currentColor" aria-hidden="true" /></span>
        </span>
      </button>
      <div className="pg-card-meta">
        <div>
          <h3>{project.title}</h3>
          <p>{project.category}{project.description ? ' — ' + project.description : ''}</p>
        </div>
        <span>{project.year || '2026'}</span>
      </div>
    </Reveal>
  );
}

export function WorkPage({ onPlay }: { onPlay: (p: Project) => void; playerOpen?: boolean }) {
  const [featured, ...rest] = projects;
  return (
    <div className="pg">
      <header className="pg-hero">
        <a className="pg-back" href="#/">← Back to home</a>
        <div className="pg-hero-split">
          <h1 className="pg-huge">Work</h1>
          <p className="pg-intro">
            SaaS product edits, ads, motion graphics and social reels, cut from Kolkata
            for clients worldwide. Pacing, colour and sound built around one job:
            holding attention. Click any project to watch it.
          </p>
        </div>
      </header>
      {featured && (
        <section className="pg-section">
          <WorkCard project={featured} onPlay={onPlay} featured />
        </section>
      )}
      <section className="pg-section pg-work-grid">
        {rest.map(p => <WorkCard key={p.id} project={p} onPlay={onPlay} />)}
      </section>
      <CtaBlock />
      <NextPage href="#/services" label="Editing services" />
    </div>
  );
}

const serviceColumns = [
  { title: 'Reels & Shorts', body: 'Hook-first vertical edits for Reels, Shorts and TikTok — captions, punchy cuts and sound design that stops the scroll.' },
  { title: 'Long-form editing', body: 'YouTube videos, podcasts and explainers structured for retention: clean pacing, b-roll, graphics, balanced mix.' },
  { title: 'Ads & SaaS videos', body: 'Product demos, feature launches and ad creatives that make software feel simple — zooms, callouts, animated UI.' },
  { title: 'Colour grading', body: 'Consistent, cinematic colour matched to your brand across every scene, from correction to final grade.' },
  { title: 'Motion graphics', body: 'Titles, lower-thirds, transitions and animated elements in After Effects that support the story.' },
];

function SlashList({ items, dark }: { items: string[]; dark?: boolean }) {
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const els = ref.current?.querySelectorAll('[data-slash]');
    if (!els?.length) return;
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.slash));
    }, { rootMargin: '-42% 0px -42% 0px' });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={'pg-slash' + (dark ? ' pg-slash-dark' : '')}>
      {items.map((item, i) => (
        <span key={item} data-slash={i} className={i === active ? 'is-active' : undefined}
          onMouseEnter={() => setActive(i)}>
          {item}{i < items.length - 1 && <em aria-hidden="true"> / </em>}
        </span>
      ))}
    </div>
  );
}

export function ServicesPage() {
  return (
    <div className="pg">
      <header className="pg-hero">
        <h1 className="pg-huge pg-huge-wide">Editing services</h1>
        <div className="pg-hero-right">
          <p className="pg-intro">
            I edit reels, ads, SaaS product videos and long-form content — by the
            project or ongoing, for creators, startups and agencies. From Kolkata,
            working remotely with clients worldwide.
          </p>
          <a className="pg-textlink" href="#/contact">Start a project <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
      </header>
      <section className="pg-section">
        <p className="pg-kicker">What I do</p>
        <SlashList items={serviceColumns.map(s => s.title)} />
        <div className="pg-service-cols">
          {serviceColumns.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.05} className="pg-service-col">
              <h3>{s.title}</h3>
              <p>{s.body}</p>
              <p className="pg-service-price">Pricing negotiable · quoted per project</p>
              <a className="pg-textlink" href="#/contact">See the service <ArrowRight size={15} aria-hidden="true" /></a>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="pg-section">
        <p className="pg-kicker">Who I work with</p>
        <p className="pg-who">Creators <em>/</em> SaaS teams <em>/</em> Agencies</p>
        <p className="pg-note">
          Tools: {portfolio.software.join(', ')}. Brief → first cut → refine → deliver
          in every format you need: vertical, square or widescreen.
        </p>
      </section>
      <CtaBlock />
      <NextPage href="#/about" label="About abhi.fx" />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="pg">
      <header className="pg-about-hero">
        <h1 className="pg-about-title">
          abhi.fx{' '}
          <img className="pg-about-photo" src={mediaUrl(portfolio.about.photograph)} alt="abhi.fx" />
          {' '}— Video Editor in Kolkata
        </h1>
        <div className="pg-about-cols">
          <p className="pg-about-lede">
            I’m abhi.fx — a freelance video editor based in Kolkata, working remotely
            with clients worldwide. I turn raw footage and screen recordings into
            clear, energetic stories.
          </p>
          <div className="pg-about-bio">
            <p>{portfolio.about.biography}</p>
            <p>{portfolio.about.background}</p>
          </div>
        </div>
      </header>
      <section className="pg-section">
        <SlashList items={['Reels & shorts', 'Ads & SaaS', 'Motion graphics']} />
        <div className="pg-service-cols pg-service-cols-3">
          {portfolio.about.approach.slice(0, 3).map((a, i) => (
            <Reveal key={a.title} delay={i * 0.05} className="pg-service-col">
              <h3>{a.title}</h3>
              <p>{a.description}</p>
            </Reveal>
          ))}
        </div>
        <p className="pg-note">
          Tools of the trade: {portfolio.software.join(', ')}. {projects.length} selected
          edits on the work page — no two projects get the same template; the edit
          follows the story.
        </p>
      </section>
      <CtaBlock />
      <NextPage href="#/contact" label="Let’s talk" />
    </div>
  );
}

type FormState = 'idle' | 'sending' | 'sent' | 'error';

const chipGroups = {
  type: ['Reel / Short', 'Long-form', 'Ad / SaaS', 'Colour grading', 'Motion graphics', 'Something else'],
  budget: ['Under ₹5k', '₹5–15k', '₹15–50k', '₹50k+', 'Not sure yet'],
  timing: ['As soon as possible', 'In 1–3 months', 'Later this year', 'Just exploring'],
  found: ['Instagram', 'YouTube', 'Google search', 'Referral', 'You messaged me', 'Other'],
};

function Chips({ label, options, value, onChange }: {
  label: string; options: string[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <fieldset className="pg-field">
      <legend>{label} <span>(optional)</span></legend>
      <div className="pg-chips">
        {options.map(o => (
          <button type="button" key={o} className={value === o ? 'is-on' : undefined}
            aria-pressed={value === o} onClick={() => onChange(value === o ? '' : o)}>{o}</button>
        ))}
      </div>
    </fieldset>
  );
}

function useKolkataTime() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const tick = () => setTime(new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata',
    }).format(new Date()));
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export function ContactPage() {
  const email = portfolio.contact.email;
  const time = useKolkataTime();
  const [state, setState] = useState<FormState>('idle');
  const [form, setForm] = useState({ name: '', email: '', company: '', type: '', about: '', success: '', budget: '', timing: '', found: '' });
  const set = (k: keyof typeof form) => (v: string) => setForm(f => ({ ...f, [k]: v }));
  const filled = [form.name, form.email, form.type, form.about, form.budget, form.timing, form.found]
    .filter(v => v.trim()).length;
  const pct = Math.round((filled / 7) * 100);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((event.currentTarget.elements.namedItem('_honey') as HTMLInputElement)?.value) return;
    setState('sending');
    try {
      const response = await fetch('https://formsubmit.co/ajax/' + email, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: form.name, email: form.email, Company: form.company || '—',
          'Project type': form.type || 'Not specified',
          'What are we making': form.about,
          'What would make it a success': form.success || '—',
          Budget: form.budget || 'Negotiable / not specified',
          Timing: form.timing || '—', 'Found via': form.found || '—',
          _subject: 'New project enquiry — abhi.fx portfolio',
          _template: 'table', _captcha: 'false',
        }),
      });
      if (!response.ok) throw new Error('send failed');
      setState('sent');
    } catch { setState('error'); }
  }

  const briefRows: [string, string][] = [
    ['From', form.name], ['Reply to', form.email], ['Company', form.company],
    ['Type', form.type], ['Budget', form.budget], ['Timing', form.timing], ['Found via', form.found],
  ];

  return (
    <div className="pg">
      <header className="pg-hero">
        <p className="pg-open"><span aria-hidden="true" /> Open to new projects.</p>
        <div className="pg-hero-split">
          <h1 className="pg-huge">Let’s talk</h1>
          <div className="pg-contact-intro">
            <p className="pg-intro">
              Two things about your video and a rough budget are enough to start.
              Pricing is negotiable; the more honest the brief, the better my answer.
            </p>
            <dl className="pg-contact-rows">
              <div><dt>Email</dt><dd><a href={'mailto:' + email}>{email}</a></dd></div>
              <div><dt>Reply</dt><dd>I reply personally, usually within a day.</dd></div>
              <div><dt>Local time</dt><dd>{time} IST, Kolkata, India</dd></div>
            </dl>
          </div>
        </div>
      </header>
      <section className="pg-section pg-contact-layout">
        {state === 'sent' ? (
          <div className="form-success" role="status">
            <CheckCircle2 size={36} strokeWidth={1.2} aria-hidden="true" />
            <h3>Brief sent.</h3>
            <p>Thanks — I’ll reply from {email} as soon as I can.</p>
            <button className="pg-pill" onClick={() => setState('idle')}>Send another</button>
          </div>
        ) : (
          <form className="pg-form" onSubmit={submit}>
            <div className="pg-form-row">
              <label className="pg-field"><span>Your name</span>
                <input required autoComplete="name" value={form.name} onChange={e => set('name')(e.target.value)} /></label>
              <label className="pg-field"><span>Email</span>
                <input required type="email" autoComplete="email" value={form.email} onChange={e => set('email')(e.target.value)} /></label>
            </div>
            <label className="pg-field"><span>Company <em>(optional)</em></span>
              <input autoComplete="organization" value={form.company} onChange={e => set('company')(e.target.value)} /></label>
            <Chips label="What kind of project?" options={chipGroups.type} value={form.type} onChange={set('type')} />
            <label className="pg-field"><span>What are we making?</span>
              <textarea required rows={3} value={form.about} onChange={e => set('about')(e.target.value)}
                placeholder="The video, who it is for and where it stands today." /></label>
            <label className="pg-field"><span>What would make it a success? <em>(optional)</em></span>
              <textarea rows={2} value={form.success} onChange={e => set('success')(e.target.value)}
                placeholder="The result you would call a win, in a sentence or two." /></label>
            <Chips label="Rough budget" options={chipGroups.budget} value={form.budget} onChange={set('budget')} />
            <Chips label="Timing" options={chipGroups.timing} value={form.timing} onChange={set('timing')} />
            <Chips label="How did you find me?" options={chipGroups.found} value={form.found} onChange={set('found')} />
            <input type="text" name="_honey" className="form-honey" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            {state === 'error' && (
              <p className="form-error" role="alert">That didn’t send. Please email me directly at{' '}
                <a href={'mailto:' + email}>{email}</a>.</p>
            )}
            <div className="pg-form-foot">
              <button className="pg-pill pg-pill-light" type="submit" disabled={state === 'sending'}>
                {state === 'sending'
                  ? <><LoaderCircle className="loading-spinner" size={18} aria-hidden="true" /> Sending…</>
                  : <>Send the brief <ArrowRight size={18} aria-hidden="true" /></>}
              </button>
              <p>I use your details only to answer you.</p>
            </div>
          </form>
        )}
        <aside className="pg-brief" aria-hidden="true">
          <BriefBucket pct={pct} />
          <div className="pg-brief-content">
            <div className="pg-brief-head"><span>Your brief</span><span>Draft</span></div>
            {briefRows.map(([k, v]) => (
              <div className="pg-brief-row" key={k}><span>{k}</span><span>{v || '…'}</span></div>
            ))}
            <div className="pg-brief-foot">
              <span>Written</span><strong>{pct}%</strong>
            </div>
          </div>
        </aside>
      </section>
      <NextPage href="#/work" label="See the work" />
    </div>
  );
}

export type { Route };
