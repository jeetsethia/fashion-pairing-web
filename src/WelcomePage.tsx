import { BRAND_MONOGRAM, Brand, PRODUCT_NAME } from './Brand'

type WelcomePageProps = { onSignIn: () => void; onCreateAccount: () => void }

export function WelcomePage({ onSignIn, onCreateAccount }: WelcomePageProps) {
  return <main className="welcome-page">
    <header className="welcome-nav"><Brand /><span className="welcome-nav-note">A LITTLE MORE YOU, EVERY DAY</span><button className="welcome-signin" onClick={onSignIn}>Sign in <span>↗</span></button></header>
    <section className="welcome-hero">
      <div className="welcome-copy"><span className="eyebrow">STYLE, STARTING WITH YOUR CLOSET</span><h1>More outfits.<br />Less second-guessing<span className="heading-period">.</span></h1><p>Bring your wardrobe into focus, see how your pieces work together, and save the looks that feel like you.</p><div className="welcome-actions"><button className="button primary" onClick={onCreateAccount}>Build your wardrobe <span>↗</span></button><button className="welcome-text-action" onClick={onSignIn}>I already have an account</button></div><div className="welcome-note"><span className="status-dot" /> Made for the clothes you already own</div></div>
      <div className="hero-board" aria-label="Illustration of a saved outfit from a digital wardrobe">
        <div className="board-label"><span>THE DAILY EDIT</span><span>LOOK 01 / 03</span></div>
        <div className="hero-look"><div className="hero-shirt" /><span className="hero-plus">＋</span><div className="hero-pants" /></div>
        <div className="board-caption"><div><span>MONDAY, RECONSIDERED</span><strong>A look from your own closet.</strong></div><span className="board-score">GOOD<br />PAIRING</span></div>
        <span className="board-stamp">{BRAND_MONOGRAM}<br />№ 01</span>
      </div>
    </section>

    <section className="welcome-features"><div className="welcome-section-heading"><div><span className="eyebrow">THE GOOD IN YOUR CLOSET</span><h2>Start with what you have.</h2></div><p>Simple tools to make your everyday wardrobe work harder.</p></div>
      <div className="welcome-feature-grid">
        <article className="welcome-feature-card"><div className="feature-art feature-wardrobe"><span className="feature-index">01 / COLLECT</span><div className="closet-tags"><span>YOUR SHIRTS <b>04</b></span><span>YOUR TROUSERS <b>03</b></span><span>YOUR COLORS <b>06</b></span></div><div className="closet-dot" /></div><div className="feature-copy"><span className="eyebrow">YOUR WARDROBE</span><h3>Keep your pieces close.</h3><p>Add garments with a few details and build a personal catalog of the clothes you own.</p></div></article>
        <article className="welcome-feature-card"><div className="feature-art feature-pairing"><span className="feature-index">02 / COMBINE</span><div className="pair-art-row"><div className="pair-art-shirt" /><span>＋</span><div className="pair-art-pants" /></div><div className="pair-art-verdict"><b>82</b><span>GOOD PAIRING</span></div></div><div className="feature-copy"><span className="eyebrow">PAIRING REVIEW</span><h3>Find a new point of view.</h3><p>Get an AI review of a top and bottom, with a score and a short explanation.</p></div></article>
        <article className="welcome-feature-card"><div className="feature-art feature-saved"><span className="feature-index">03 / REMEMBER</span><div className="saved-art-card"><span>LOOK NO. 08</span><strong>Sunday<br />in the city</strong><div><i /><i /></div></div><span className="saved-art-tag">SAVED</span></div><div className="feature-copy"><span className="eyebrow">SAVED LOOKS</span><h3>Keep the combinations you love.</h3><p>Name and save a reviewed outfit, then find it again in your personal archive.</p></div></article>
      </div>
    </section>

    <section className="welcome-next"><div className="welcome-section-heading"><div><span className="eyebrow">ON OUR MOODBOARD</span><h2>Next, a little further.</h2></div><p>Two ideas we’re exploring for what comes after your digital wardrobe.</p></div>
      <div className="next-feature-grid">
        <article className="next-feature-card shopping-card"><div className="next-card-art"><span className="coming-badge">COMING SOON</span><div className="shopping-ticket"><span>CONSIDERED ADDITION</span><strong>Will it work<br />with what I own?</strong><b>↗</b></div><span className="ticket-orbit">+</span></div><div className="next-card-copy"><span className="eyebrow">01 / SHOPPING</span><h3>Shop with your wardrobe in mind.</h3><p>Explore pieces that complement what’s already hanging in your closet.</p></div></article>
        <article className="next-feature-card planning-card"><div className="next-card-art"><span className="coming-badge">COMING SOON</span><div className="week-plan"><span>YOUR WEEK, WELL DRESSED</span><div><b>MON</b><i /><em>01</em></div><div><b>TUE</b><i /><em>02</em></div><div><b>WED</b><i /><em>03</em></div></div><span className="plan-spark">✳</span></div><div className="next-card-copy"><span className="eyebrow">02 / FIT PLANNING</span><h3>Plan outfits around your days.</h3><p>Set aside looks for the plans, places, and moments coming up.</p></div></article>
      </div>
    </section>
    <section className="welcome-cta"><span className="eyebrow">A WARDROBE IN PROGRESS</span><h2>Let’s start with your next favorite look.</h2><button className="button dark" onClick={onCreateAccount}>Make it yours <span>↗</span></button></section>
    <footer className="welcome-footer"><Brand /><span>PERSONAL STYLE, THOUGHTFULLY PUT TOGETHER</span><small>© {new Date().getFullYear()} {PRODUCT_NAME.toUpperCase()}</small></footer>
  </main>
}
