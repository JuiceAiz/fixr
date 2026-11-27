import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Bookmark,
  CalendarDays,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  CreditCard,
  FileText,
  Globe2,
  Hammer,
  House,
  Info,
  LockKeyhole,
  LogIn,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Moon,
  Paintbrush,
  Plus,
  SendHorizontal,
  ReceiptText,
  Search,
  Sun,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
  Wrench,
  Zap,
} from 'lucide-react'
import { getProvider, providers, type Provider } from './providers'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './App.css'

type Page =
  | 'home'
  | 'account'
  | 'providers'
  | 'saved'
  | 'bookings'
  | 'messages'
  | 'settings'
  | 'provider'
  | 'chat'
  | 'tracking'
  | 'complete'
  | 'review'
  | 'receipt'
  | 'notifications'
  | 'help'
  | 'about'
  | 'privacy'
  | 'join'
type BookingStage = 'confirmed' | 'inspection' | 'completed'
type ChatMessage = { sender: 'customer' | 'provider'; content: string; time: string }

type AppState = {
  page: Page
  stage: BookingStage | null
  reviewSubmitted: boolean
  savedProviders: string[]
  providerId: string
  conversations: Record<string, ChatMessage[]>
  theme: 'light' | 'dark'
}

const STORAGE_KEY = 'fixr-website-state'
const ROUTES: Record<Page, string> = {
  home: '/',
  providers: '/providers',
  saved: '/saved',
  bookings: '/bookings',
  messages: '/messages',
  settings: '/settings',
  provider: '/provider',
  chat: '/messages',
  tracking: '/bookings/tracking',
  complete: '/bookings/complete',
  review: '/bookings/review',
  receipt: '/bookings/receipt',
  notifications: '/notifications',
  help: '/help',
  about: '/about',
  privacy: '/privacy',
  join: '/become-a-provider',
  account: '/account',
}
const EXISTING_FEMI_MESSAGES: ChatMessage[] = [
  { sender: 'customer', content: 'Hi, I have a leak under my kitchen sink. Could you take a look?', time: '9:41 AM' },
  { sender: 'provider', content: 'Hi Amara! I can help with that. A photo would help me understand what’s going on.', time: '9:43 AM' },
  { sender: 'customer', content: 'It’s dripping from the pipe joint. I can do Tuesday morning.', time: '9:45 AM' },
  { sender: 'provider', content: 'Thanks, that looks like a worn joint. I can repair it Tuesday at 9:00 AM.', time: '9:46 AM' },
]

const categories = [
  { name: 'Plumbing', icon: Wrench },
  { name: 'Cleaning', icon: Sparkles },
  { name: 'Electrical', icon: Zap },
  { name: 'Painting', icon: Paintbrush },
  { name: 'Air conditioning', icon: Settings2 },
  { name: 'Appliance repairs', icon: Zap },
  { name: 'Repairs', icon: Hammer },
]

const defaultAppState: AppState = {
  page: 'home',
  stage: null,
  reviewSubmitted: false,
  savedProviders: [],
  providerId: 'femi-plumbing',
  conversations: { 'femi-plumbing': EXISTING_FEMI_MESSAGES },
  theme: 'light',
}

function pageFromPathname(pathname: string): Page {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (/^\/providers\/[^/]+$/.test(path)) return 'provider'
  if (/^\/messages\/[^/]+$/.test(path)) return 'chat'
  return (Object.entries(ROUTES).find(([, route]) => route === path)?.[0] as Page | undefined) ?? 'home'
}

function readAppState(): AppState {
  const path = window.location.pathname.replace(/\/+$/, '')
  const pathProviderId = path.startsWith('/providers/') ? path.split('/').pop() : undefined
  const pathConversationProviderId = path.startsWith('/messages/') ? path.split('/').pop() : undefined
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return { ...defaultAppState, page: pageFromPathname(path), providerId: pathProviderId ?? pathConversationProviderId ?? defaultAppState.providerId }
    const saved = JSON.parse(stored) as Partial<AppState>
    return {
      ...defaultAppState,
      ...saved,
      page: pageFromPathname(window.location.pathname),
      providerId: pathProviderId ?? pathConversationProviderId ?? saved.providerId ?? defaultAppState.providerId,
      conversations: {
        ...defaultAppState.conversations,
        ...saved.conversations,
      },
    }
  } catch {
    return defaultAppState
  }
}

function App() {
  const [app, setApp] = useState<AppState>(readAppState)
  const [searchValue, setSearchValue] = useState('')
  const [activeCategory, setActiveCategory] = useState('All services')
  const [sortOrder, setSortOrder] = useState('recommended')
  const [location, setLocation] = useState('Port Harcourt, Rivers')
  const [locationOpen, setLocationOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [review, setReview] = useState('')
  const [rating, setRating] = useState(0)
  const [toast, setToast] = useState('')
  const [dialog, setDialog] = useState('')
  const [accountUser, setAccountUser] = useState<{ id: string; email?: string } | null>(null)
  const [accountMessage, setAccountMessage] = useState('')
  const [accountError, setAccountError] = useState('')
  const [accountLoading, setAccountLoading] = useState(false)
  const [providerApplicationLoading, setProviderApplicationLoading] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(app))
    document.documentElement.dataset.theme = app.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', app.theme === 'dark' ? '#101923' : '#f3f6fa')
  }, [app])

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname.replace(/\/+$/, '')
      const pathProviderId = path.startsWith('/providers/') ? path.split('/').pop() : undefined
      const pathConversationProviderId = path.startsWith('/messages/') ? path.split('/').pop() : undefined
      setApp((current) => ({
        ...current,
        page: pageFromPathname(path),
        providerId: pathProviderId ?? pathConversationProviderId ?? current.providerId,
      }))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!supabase) return
    let active = true
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        setAccountError(error.message)
        return
      }
      const user = data.session?.user
      setAccountUser(user ? { id: user.id, email: user.email } : null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user
      setAccountUser(user ? { id: user.id, email: user.email } : null)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const navigate = (page: Page, entityId?: string) => {
    const path = page === 'provider' && entityId ? `/providers/${encodeURIComponent(entityId)}`
      : page === 'chat' && entityId ? `/messages/${encodeURIComponent(entityId)}`
        : ROUTES[page]
    if (window.location.pathname !== path) window.history.pushState({ page }, '', path)
    setApp((current) => ({ ...current, page }))
    setLocationOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const activeProvider = getProvider(app.providerId)
  const isSaved = app.savedProviders.includes(activeProvider.id)

  const openProvider = (providerId: string) => {
    setApp((current) => ({ ...current, providerId }))
    navigate('provider', providerId)
  }

  const openConversation = (providerId: string) => {
    setApp((current) => ({
      ...current,
      providerId,
      conversations: current.conversations[providerId]
        ? current.conversations
        : { ...current.conversations, [providerId]: [] },
    }))
    setMessage('')
    navigate('chat', providerId)
  }

  const toggleSaved = (providerId = activeProvider.id) => {
    setApp((current) => ({
      ...current,
      savedProviders: current.savedProviders.includes(providerId)
        ? current.savedProviders.filter((id) => id !== providerId)
        : [...current.savedProviders, providerId],
    }))
    const provider = getProvider(providerId)
    setToast(app.savedProviders.includes(providerId) ? `Removed ${provider.name} from saved pros` : `${provider.name} saved`)
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setActiveCategory('All services')
    navigate('providers')
  }

  const acceptBooking = () => {
    setApp((current) => ({ ...current, stage: 'confirmed' }))
    navigate('tracking')
    setToast('Sample booking journey started on this device')
  }

  const confirmInspection = () => {
    setApp((current) => ({ ...current, stage: 'completed' }))
    navigate('complete')
    setToast('Sample journey advanced on this device')
  }

  const submitReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!rating) {
      setToast('Choose a star rating before submitting')
      return
    }
    setApp((current) => ({ ...current, reviewSubmitted: true }))
    navigate('complete')
    setToast('Thanks — your review was saved on this device')
  }

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!message.trim()) return
    const text = message.trim()
    setApp((current) => ({
      ...current,
      conversations: {
        ...current.conversations,
        [current.providerId]: [
          ...(current.conversations[current.providerId] ?? []),
          { sender: 'customer', content: text, time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) },
        ],
      },
    }))
    setMessage('')
    setToast('Message saved in this browser')
  }

  const resetWebsiteData = () => {
    localStorage.removeItem(STORAGE_KEY)
    setApp({ ...defaultAppState, page: 'settings' })
    setReview('')
    setRating(0)
    setToast('Saved browser data was cleared')
  }

  const toggleTheme = () => {
    setApp((current) => ({ ...current, theme: current.theme === 'light' ? 'dark' : 'light' }))
  }

  const navigateToHelp = () => navigate('help')

  const conversationProviders = providers.filter((provider) => app.conversations[provider.id])
  const savedProviders = providers.filter((provider) => app.savedProviders.includes(provider.id))

  const setStage = (stage: BookingStage) => setApp((current) => ({ ...current, stage }))

  const notifyLocation = (nextLocation: string) => {
    setLocation(nextLocation)
    setLocationOpen(false)
    setToast(`Example service area set to ${nextLocation}`)
  }

  const submitAccount = async (event: FormEvent<HTMLFormElement>, mode: 'sign-in' | 'sign-up' | 'reset', fullName = '') => {
    event.preventDefault()
    setAccountError('')
    setAccountMessage('')
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    if (!supabase) {
      setAccountError('Account sign-in needs your Supabase project URL and public anon key. Add them to a local .env file using .env.example as a guide.')
      return
    }
    if (!email || (mode !== 'reset' && !password)) {
      setAccountError(mode === 'reset' ? 'Enter your email address.' : 'Enter both your email address and password.')
      return
    }
    setAccountLoading(true)
    try {
      const result = mode === 'sign-up'
        ? await supabase.auth.signUp({ email, password, options: { data: { display_name: fullName.trim() } } })
        : mode === 'reset'
          ? await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/account` })
          : await supabase.auth.signInWithPassword({ email, password })
      if (result.error) {
        setAccountError(result.error.message)
        return
      }
      setAccountMessage(mode === 'sign-up' ? 'Check your email to confirm your new account.' : mode === 'reset' ? 'If that email belongs to an account, you’ll receive a reset link.' : 'You’re signed in.')
      if (mode === 'sign-in') navigate('home')
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : 'Account request failed. Please try again.')
    } finally {
      setAccountLoading(false)
    }
  }

  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) {
      setAccountError(error.message)
      return
    }
    setAccountUser(null)
    setAccountMessage('You have signed out.')
  }

  const submitProviderApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAccountError('')
    if (!accountUser) {
      setAccountError('Sign in before submitting a provider application.')
      return
    }
    if (!supabase) {
      setAccountError('Provider applications need a configured Supabase project. Add its URL and public anon key to .env.')
      return
    }
    const formData = new FormData(event.currentTarget)
    setProviderApplicationLoading(true)
    try {
      const { error } = await supabase.from('providers').insert({
        owner_id: accountUser.id,
        business_name: String(formData.get('business_name') ?? '').trim(),
        trade: String(formData.get('trade') ?? '').trim(),
        description: String(formData.get('description') ?? '').trim(),
        location: String(formData.get('location') ?? '').trim(),
        is_available: false,
        verification_status: 'pending',
      })
      if (error) {
        setAccountError(error.message)
        return
      }
      event.currentTarget.reset()
      setToast('Application submitted for review. Your listing is not public yet.')
      navigate('home')
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : 'Application failed. Please try again.')
    } finally {
      setProviderApplicationLoading(false)
    }
  }

  const pageTitle: Partial<Record<Page, string>> = {
    home: 'Find the right pro for the job',
    account: 'Your Fixr account',
    providers: 'Find a service provider',
    saved: 'Saved providers',
    bookings: 'Your bookings',
    messages: 'Messages',
    settings: 'Settings',
    provider: activeProvider.name,
    chat: activeProvider.name,
    tracking: 'Case-study booking preview',
    complete: 'Case-study preview',
    review: 'Sample review flow',
    receipt: 'Sample cost summary',
    notifications: 'Notifications',
    help: 'Help centre',
    about: 'About Fixr',
    privacy: 'Privacy & safety',
    join: 'Join Fixr as a provider',
  }

  return (
    <div className={`app-shell theme-${app.theme}`}>
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate('home')} aria-label="Fixr home">
          <span className="brand-mark">f</span>
          <span>fixr<span className="brand-period">.</span></span>
        </button>
        <div className="sidebar-label">MENU</div>
        <nav className="side-nav" aria-label="Main navigation">
          <NavButton icon={<House />} label="Home" active={app.page === 'home'} onClick={() => navigate('home')} />
          <NavButton icon={<Search />} label="Find a pro" active={app.page === 'providers'} onClick={() => navigate('providers')} />
          <NavButton icon={<CalendarDays />} label="Bookings" active={app.page === 'bookings' || app.page === 'tracking'} onClick={() => navigate('bookings')} badge={app.stage ? '1' : undefined} />
          <NavButton icon={<MessagesSquare />} label="Messages" active={app.page === 'messages' || app.page === 'chat'} onClick={() => navigate('messages')} badge={conversationProviders.length ? String(conversationProviders.length) : undefined} />
        </nav>
        <div className="sidebar-label sidebar-label-spaced">YOUR ACCOUNT</div>
        <nav className="side-nav" aria-label="Account navigation">
          <NavButton icon={<Bookmark />} label="Saved pros" active={app.page === 'saved'} onClick={() => navigate('saved')} badge={app.savedProviders.length ? String(app.savedProviders.length) : undefined} />
          <NavButton icon={<Bell />} label="Notifications" active={app.page === 'notifications'} onClick={() => navigate('notifications')} />
          <NavButton icon={<Settings2 />} label="Settings" active={app.page === 'settings'} onClick={() => navigate('settings')} />
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><ShieldCheck size={18} /></span>
            <strong>Need a hand?</strong>
            <p>Get clear guidance on choosing a provider and agreeing on a job.</p>
            <button onClick={navigateToHelp}>How it works <ArrowRight size={14} /></button>
          </div>
          <button className="account-chip" onClick={() => navigate('account')}>
            <span className="avatar avatar-customer">{accountUser?.email?.slice(0, 1).toUpperCase() ?? 'G'}</span>
            <span className="account-copy"><strong>{accountUser?.email ?? 'Guest account'}</strong><small>{accountUser ? 'Signed in' : 'Sign in to manage account'}</small></span>
            {accountUser ? <ChevronDown size={16} /> : <LogIn size={16} />}
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark">f</span><strong>fixr<span className="brand-period">.</span></strong>
          </div>
          <button className="location-switch" aria-expanded={locationOpen} aria-haspopup="menu" onClick={() => setLocationOpen((open) => !open)}>
            <MapPin size={16} /><span>{location}</span><ChevronDown size={15} />
          </button>
          <div className="topbar-right">
            <button className="theme-control" role="switch" aria-checked={app.theme === 'dark'} aria-label={`Switch to ${app.theme === 'dark' ? 'light' : 'dark'} mode`} onClick={toggleTheme}>
              <span className="theme-switch-track"><Sun size={13} /><span className="theme-switch-thumb" /><Moon size={13} /></span>
              <span className="theme-control-label">{app.theme === 'dark' ? 'Dark' : 'Light'}</span>
            </button>
            <button className="icon-button notification-button" aria-label="Open notifications" onClick={() => navigate('notifications')}>
              <Bell size={19} />
            </button>
            <button className="avatar avatar-customer top-avatar" aria-label="Open account" onClick={() => navigate('account')}>{accountUser?.email?.slice(0, 1).toUpperCase() ?? 'G'}</button>
          </div>
          {locationOpen && <div className="location-menu" role="menu" aria-label="Choose an example service area"><strong>Choose an example area</strong>{['Port Harcourt, Rivers', 'Lagos, Lagos', 'Abuja, FCT', 'Benin City, Edo'].map((city) => <button key={city} role="menuitem" onClick={() => notifyLocation(city)}><MapPin size={14} />{city}{city === location && <Check size={14} />}</button>)}</div>}
        </header>

        <div className="page-wrap">
          <div className="mobile-page-title">
            {app.page !== 'home' && <button className="back-button" onClick={() => navigate(app.page === 'chat' ? 'messages' : 'home')} aria-label="Go back"><ArrowLeft size={18} /></button>}
            <h1>{pageTitle[app.page]}</h1>
          </div>
          {app.page === 'home' && (
            <HomePage
              providersList={providers}
              searchValue={searchValue}
              onSearchChange={setSearchValue}
              onSearch={handleSearch}
              activeCategory={activeCategory}
              onCategory={setActiveCategory}
              onProvider={openProvider}
              onMessage={openConversation}
              savedProviders={app.savedProviders}
              onSave={toggleSaved}
              onViewAll={() => navigate('providers')}
              location={location}
              onLocation={() => setLocationOpen(true)}
            />
          )}
          {app.page === 'providers' && <DirectoryPage providersList={providers} category={activeCategory} setCategory={setActiveCategory} searchValue={searchValue} onSearchChange={setSearchValue} sortOrder={sortOrder} setSortOrder={setSortOrder} savedProviders={app.savedProviders} onSave={toggleSaved} onProvider={openProvider} onMessage={openConversation} location={location} onLocation={() => setLocationOpen(true)} />}
          {app.page === 'saved' && <SavedPage savedProviders={savedProviders} onBrowse={() => navigate('providers')} onProvider={openProvider} onMessage={openConversation} onRemove={toggleSaved} />}
          {app.page === 'provider' && <ProviderPage provider={activeProvider} saved={isSaved} onSave={() => toggleSaved(activeProvider.id)} onMessage={() => openConversation(activeProvider.id)} onBook={() => openConversation(activeProvider.id)} onPhoto={(photo) => setDialog(photo)} onHelp={navigateToHelp} />}
          {app.page === 'chat' && <ChatPage provider={activeProvider} messages={app.conversations[app.providerId] ?? []} message={message} setMessage={setMessage} onSend={sendMessage} onBook={acceptBooking} stage={app.providerId === 'femi-plumbing' ? app.stage : null} onProvider={() => openProvider(activeProvider.id)} />}
          {app.page === 'bookings' && <BookingsPage stage={app.stage} onOpen={() => navigate(app.stage === 'completed' ? 'complete' : 'tracking')} onBrowse={() => navigate('providers')} onHelp={navigateToHelp} />}
          {app.page === 'messages' && <MessagesPage conversationProviders={conversationProviders} conversations={app.conversations} onOpen={openConversation} onBrowse={() => navigate('providers')} />}
          {app.page === 'tracking' && <TrackingPage stage={app.stage ?? 'confirmed'} onArrive={() => { setStage('inspection'); setToast('Sample journey advanced. Review the example price change.') }} onApprove={confirmInspection} onChat={() => openConversation('femi-plumbing')} onReceipt={() => navigate('receipt')} />}
          {app.page === 'complete' && <CompletePage reviewSubmitted={app.reviewSubmitted} onReview={() => navigate('review')} onReceipt={() => navigate('receipt')} onHome={() => navigate('home')} />}
          {app.page === 'review' && <ReviewPage rating={rating} setRating={setRating} review={review} setReview={setReview} onSubmit={submitReview} />}
          {app.page === 'receipt' && <ReceiptPage onBack={() => navigate('complete')} onDownload={() => window.print()} />}
          {app.page === 'settings' && <SettingsPage onReset={resetWebsiteData} savedCount={app.savedProviders.length} theme={app.theme} onToggleTheme={toggleTheme} onAccount={() => navigate('account')} onSaved={() => navigate('saved')} onPrivacy={() => navigate('privacy')} onHelp={navigateToHelp} onAbout={() => navigate('about')} onProviderJoin={() => navigate('join')} />}
          {app.page === 'notifications' && <NotificationsPage stage={app.stage} conversationCount={conversationProviders.length} onOpenBooking={() => navigate(app.stage === 'completed' ? 'complete' : 'tracking')} onOpenMessages={() => navigate('messages')} />}
          {app.page === 'help' && <HelpPage onAccount={() => navigate('account')} onBrowse={() => navigate('providers')} />}
          {app.page === 'about' && <AboutPage onBrowse={() => navigate('providers')} onJoin={() => navigate('join')} />}
          {app.page === 'privacy' && <PrivacyPage />}
          {app.page === 'account' && <AccountPage onBrowse={() => navigate('providers')} user={accountUser} error={accountError} message={accountMessage} loading={accountLoading} onSubmit={submitAccount} onSignOut={signOut} />}
          {app.page === 'join' && <ProviderJoinPage onBack={() => navigate('home')} onAccount={() => navigate('account')} user={accountUser} error={accountError} loading={providerApplicationLoading} onSubmit={submitProviderApplication} />}
        </div>
        <footer className="site-footer">
          <span>© 2026 Fixr</span>
          <span className="footer-note"><ShieldCheck size={14} /> Built around trust, not guesswork.</span>
          <button onClick={() => navigate('about')}>About Fixr</button>
          <button onClick={() => navigate('privacy')}>Privacy &amp; safety</button>
        </footer>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <NavButton icon={<House />} label="Home" active={app.page === 'home'} onClick={() => navigate('home')} />
        <NavButton icon={<Search />} label="Find a pro" active={app.page === 'providers'} onClick={() => navigate('providers')} />
        <NavButton icon={<CalendarDays />} label="Bookings" active={app.page === 'bookings' || app.page === 'tracking'} onClick={() => navigate('bookings')} />
        <NavButton icon={<MessagesSquare />} label="Messages" active={app.page === 'messages' || app.page === 'chat'} onClick={() => navigate('messages')} />
        <NavButton icon={<Settings2 />} label="Settings" active={app.page === 'settings'} onClick={() => navigate('settings')} />
      </nav>
      {dialog && <div className="image-dialog-backdrop" role="presentation" onClick={() => setDialog('')}><button className="image-dialog-close" aria-label="Close image" onClick={() => setDialog('')}>×</button><img className="image-dialog" src={dialog} alt="Provider portfolio work enlarged" onClick={(event) => event.stopPropagation()} /></div>}
      {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
    </div>
  )
}

function NavButton({ icon, label, active, onClick, badge }: { icon: ReactNode; label: string; active: boolean; onClick: () => void; badge?: string }) {
  return (
    <button className={`nav-button${active ? ' active' : ''}`} onClick={onClick}>
      <span className="nav-icon">{icon}</span><span>{label}</span>{badge && <small className="nav-badge">{badge}</small>}
    </button>
  )
}

function SectionHeading({ title, link, onClick }: { title: string; link?: string; onClick?: () => void }) {
  return <div className="section-heading"><h2>{title}</h2>{link && <button className="text-link" onClick={onClick}>{link}<ArrowRight size={15} /></button>}</div>
}

function MarketplaceNotice() {
  return <div className="marketplace-notice"><Info size={16} /><span><strong>Marketplace setup is not connected yet.</strong> Profiles and images are illustrative examples. Configure a live provider data source before publishing listings.</span><a href="/help">Setup information</a></div>
}

function ProviderAvatar({ provider, size = 'normal' }: { provider: Provider; size?: 'normal' | 'large' }) {
  return <span className={`avatar avatar-provider avatar-${provider.color} ${size === 'large' ? 'avatar-large' : ''}`}><img src={provider.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.nextElementSibling?.removeAttribute('hidden') }} /><span aria-hidden="true" hidden>{provider.initials}</span></span>
}

function HomePage({
  providersList,
  searchValue,
  onSearchChange,
  onSearch,
  activeCategory,
  onCategory,
  onProvider,
  onMessage,
  savedProviders,
  onSave,
  onViewAll,
  location,
  onLocation,
}: {
  providersList: Provider[]
  searchValue: string
  onSearchChange: (value: string) => void
  onSearch: (event: FormEvent<HTMLFormElement>) => void
  activeCategory: string
  onCategory: (value: string) => void
  onProvider: (providerId: string) => void
  onMessage: (providerId: string) => void
  savedProviders: string[]
  onSave: (providerId: string) => void
  onViewAll: () => void
  location: string
  onLocation: () => void
}) {
  const filteredProviders = providersList.filter((provider) => {
    const query = searchValue.trim().toLowerCase()
    const matchesSearch = !query || `${provider.name} ${provider.trade}`.toLowerCase().includes(query)
    const matchesCategory = activeCategory === 'All services' || provider.trade.toLowerCase().includes(activeCategory.toLowerCase()) || provider.skills.some((skill) => skill.toLowerCase().includes(activeCategory.toLowerCase()))
    const matchesLocation = provider.location.toLowerCase().includes(location.split(',')[0].toLowerCase())
    return matchesSearch && matchesCategory && matchesLocation
  })

  return (
    <>
      <MarketplaceNotice />
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR NEIGHBOURHOOD, SORTED</div>
          <h1>Find the right pro<br /><span>for the job.</span></h1>
          <p>Browse service profiles and start with a clear conversation.</p>
        </div>
        <div className="welcome-visual" aria-hidden="true">
          <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
          <div className="visual-spark spark-one">✳</div><div className="visual-spark spark-two">✦</div>
          <span className="visual-stamp"><Info size={16} /> SAMPLE PROFILES</span>
          <span className="visual-tool"><Wrench size={34} /></span>
        </div>
      </section>

      <div className="trust-stats">
        <div><span className="stat-icon stat-blue"><UserRound size={17} /></span><strong>{providersList.length}</strong><small>sample profiles</small></div>
        <div><span className="stat-icon stat-green"><CheckCheck size={17} /></span><strong>Local</strong><small>services in one place</small></div>
        <div><span className="stat-icon stat-gold"><Star size={17} /></span><strong>Clear<span className="stat-denom"> quotes</span></strong><small>before booking</small></div>
        <div className="stats-note"><ShieldCheck size={16} /> Review the price before a job</div>
      </div>

      <form className="search-bar" onSubmit={onSearch}>
        <Search size={20} />
        <input aria-label="Search services or providers" value={searchValue} onChange={(event) => onSearchChange(event.target.value)} placeholder="What do you need help with?" />
        <span className="search-divider" />
        <button className="search-location" type="button" onClick={onLocation}><MapPin size={15} /> {location.split(',')[0]}</button>
        <button type="submit" className="search-submit">Search <ArrowRight size={16} /></button>
      </form>

      <div className="home-columns">
        <div className="home-primary">
          <div className="categories-row">
            {categories.map(({ name, icon: Icon }) => (
              <button key={name} type="button" className={`category-chip${activeCategory === name ? ' selected' : ''}`} onClick={() => onCategory(activeCategory === name ? 'All services' : name)}>
                <span><Icon size={18} /></span>{name}
              </button>
            ))}
            <button type="button" className={`category-chip category-all${activeCategory === 'All services' ? ' selected' : ''}`} onClick={() => onCategory('All services')}><span><Plus size={18} /></span>All services</button>
          </div>
          <div className="category-mobile-select">
            <label htmlFor="mobile-category">Browse by category</label><select id="mobile-category" value={activeCategory} onChange={(event) => onCategory(event.target.value)}><option>All services</option>{categories.map(({ name }) => <option key={name}>{name}</option>)}</select>
          </div>
          <SectionHeading title="Example service profiles" link="See all" onClick={onViewAll} />
          {filteredProviders.length ? (
            <div className="provider-list">
              {filteredProviders.map((provider) => (
                <article key={provider.id} className={`provider-card${provider.featured ? ' featured-provider' : ''}`}>
                  <button className="provider-card-main" onClick={() => onProvider(provider.id)} aria-label={`View ${provider.name} profile`}>
                    <ProviderAvatar provider={provider} size={provider.featured ? 'large' : 'normal'} />
                    <span className="provider-info">
                      <strong>{provider.name}</strong>
                      <small>{provider.trade}</small>
                      <span className="provider-meta"><span><Info size={13} /> Sample profile</span><i /><span><MapPin size={13} /> {provider.location}</span></span>
                    </span>
                    <ChevronRight className="provider-chevron" size={19} />
                  </button>
                  <div className="featured-foot"><span><Info size={14} /> Illustrative listing · not verified</span><button className="save-button" onClick={() => onSave(provider.id)} aria-label={savedProviders.includes(provider.id) ? `Unsave ${provider.name}` : `Save ${provider.name}`}><Bookmark size={16} fill={savedProviders.includes(provider.id) ? 'currentColor' : 'none'} />{savedProviders.includes(provider.id) ? 'Saved' : 'Save'}</button></div>
                  <div className="provider-card-actions">
                    <span className="provider-distance"><Info size={13} /> Example listing</span>
                    <button className="button button-outline button-small" onClick={() => onProvider(provider.id)}>View profile</button>
                    <button className="button button-primary button-small" onClick={() => onMessage(provider.id)}><MessageCircle size={15} /> Message</button>
                  </div>
                </article>
              ))}
            </div>
          ) : <div className="empty-search"><Search size={20} /><strong>No matching sample profiles</strong><span>Try Port Harcourt, another trade, or clear the search filters.</span><button className="button button-outline button-small" onClick={() => { onSearchChange(''); onCategory('All services') }}>Clear filters</button></div>}
          <SectionHeading title="Start with a clear agreement" link="Browse profiles" onClick={onViewAll} />
          <div className="how-it-works-grid">
            <article><span>01</span><strong>Compare profiles</strong><small>Review a provider’s service area and listed skills.</small></article>
            <article><span>02</span><strong>Discuss the job</strong><small>Share your needs and agree on the scope before work.</small></article>
          </div>
        </div>
        <aside className="home-aside">
          <div className="aside-card upcoming-card">
            <div className="aside-heading"><h3>Your next step</h3><span className="live-dot" /></div>
            {activeCategory === 'All services' ? (
              <>
                <span className="aside-illustration"><CalendarDays size={23} /></span>
                <strong>Book with confidence</strong>
                <p>Message a provider and agree on the scope before anyone starts.</p>
                <div className="mini-steps"><span><i>1</i> Choose a pro</span><span><i>2</i> Agree on a quote</span><span><i>3</i> Approve the work</span></div>
              </>
            ) : (
              <>
                <span className="aside-illustration"><Search size={22} /></span>
                <strong>Looking for {activeCategory.toLowerCase()}?</strong>
                <p>Browse service profiles and compare listed skills and availability details.</p>
                <button className="aside-action" onClick={() => onCategory('All services')}>Show all providers <ArrowRight size={14} /></button>
              </>
            )}
          </div>
          <div className="pro-tip-card"><span className="tip-icon"><Sparkles size={17} /></span><div><strong>A little tip</strong><p>Share a photo in chat to help your pro understand the job before quoting.</p></div></div>
          <div className="safe-note"><ShieldCheck size={17} /><span><strong>Clear agreements matter</strong><small>Confirm the price and scope directly with your provider.</small></span></div>
        </aside>
      </div>
    </>
  )
}

function ProviderPage({ provider, saved, onSave, onMessage, onBook, onPhoto, onHelp }: { provider: Provider; saved: boolean; onSave: () => void; onMessage: () => void; onBook: () => void; onPhoto: (photo: string) => void; onHelp: () => void }) {
  return (
    <div className="detail-layout">
      <div className="detail-main">
        <div className="profile-hero">
          <div className="profile-cover"><img className="profile-cover-image" src={provider.cover} alt={`${provider.name} work`} /><span className="cover-grid" />          <span className="cover-stamp"><Info size={15} /> SAMPLE PROFILE</span></div>
          <div className="profile-head">
            <ProviderAvatar provider={provider} size="large" />
            <div className="profile-name"><h2>{provider.name} {provider.verified && <BadgeCheck className="verified-icon" size={20} fill="currentColor" />}</h2><p>{provider.trade}</p><span><MapPin size={13} /> {provider.location}</span></div>
            <button className={`profile-save${saved ? ' is-saved' : ''}`} onClick={onSave}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save pro'}</button>
          </div>
        </div>
        <div className="profile-stats">
          <div><strong>Sample</strong><small>illustrative listing</small></div>
          <div><strong>No reviews</strong><small>not a live provider</small></div>
          <div><strong>{provider.trade}</strong><small>example service</small></div>
          <div><strong>{provider.location.split(',')[0]}</strong><small>example area</small></div>
        </div>
        <section className="content-card about-card"><SectionHeading title="About this sample profile" /><p>{provider.description}</p><div className="credential-row"><span><Info size={17} /> Not verified or bookable</span><span><MapPin size={17} /> Example area: {provider.location}</span></div></section>
        <section className="content-card"><SectionHeading title="Services" /><div className="service-tags">{provider.skills.map((skill) => <span key={skill}>{skill}</span>)}</div></section>
        <section className="content-card"><SectionHeading title="Work photos" link={`${provider.portfolio.length} photos`} /><div className="work-samples">{provider.portfolio.map((photo, index) => <button key={photo} className="work-sample work-photo" aria-label={`View work photo ${index + 1}`} onClick={() => onPhoto(photo)}><img src={photo} alt={`Example ${provider.trade.toLowerCase()} work, image ${index + 1}`} loading="lazy" /></button>)}</div><p className="subtle-copy"><Info size={14} /> Portfolio images are illustrative stock photos, not verified job evidence.</p></section>
        <section className="content-card review-card"><SectionHeading title="Customer reviews" /><div className="empty-reviews"><Star size={19} /><strong>No customer reviews</strong><span>Reviews can appear when a live booking and review service are connected.</span></div></section>
      </div>
      <aside className="booking-aside content-card">
        <span className="availability"><Info size={14} /> SAMPLE PROFILE</span>
        <h3>Talk through your job</h3><p>Get a clear quote before you book. No surprises, no pressure.</p>
        <div className="quote-range"><small>Pricing</small><strong>{provider.price}</strong></div>
        <button className="button button-primary button-block" onClick={onMessage}><MessageCircle size={17} /> Open chat preview</button>
        <button className="button button-outline button-block" onClick={onBook}><CalendarDays size={16} /> Discuss a booking</button>
        <div className="protected-note"><Info size={17} /><span><strong>Example only</strong><small>Bookings, provider availability, and payment are not connected.</small></span></div>
        <button className="text-link help-link" onClick={onHelp}>How Fixr works <ArrowRight size={14} /></button>
      </aside>
    </div>
  )
}

function ChatPage({ provider, messages, message, setMessage, onSend, onBook, stage, onProvider }: { provider: Provider; messages: ChatMessage[]; message: string; setMessage: (value: string) => void; onSend: (event: FormEvent<HTMLFormElement>) => void; onBook: () => void; stage: BookingStage | null; onProvider: () => void }) {
  const hasExistingConversation = provider.id === 'femi-plumbing'
  return (
    <div className="chat-layout">
      <section className="chat-panel">
        <div className="chat-profile">
          <button className="chat-provider-link" onClick={onProvider}><ProviderAvatar provider={provider} /><span><strong>{provider.name}</strong><small><Info size={12} /> Sample profile · not connected</small></span></button>
          <button className="icon-button chat-profile-button" aria-label="View provider profile" onClick={onProvider}><UserRound size={18} /></button>
        </div>
        <div className="chat-protection"><Info size={16} /><span><strong>Local chat preview.</strong> Messages are stored in this browser and are not delivered.</span></div>
        <div className="chat-date">CASE-STUDY CONVERSATION</div>
        {messages.length ? messages.map((entry, index) => (
          <div key={`${entry.time}-${index}`} className={`chat-message ${entry.sender === 'customer' ? 'mine' : 'theirs'}`}>
            {entry.sender === 'provider' && <span className="mini-avatar"><img src={provider.image} alt="" /></span>}
            {entry.content}<small>{entry.time}{entry.sender === 'customer' && <CheckCheck size={12} />}</small>
          </div>
        )) : <div className="chat-empty"><span className="chat-empty-icon"><MessagesSquare size={20} /></span><strong>Your conversation starts here.</strong><span>Tell {provider.name.split(' ')[0]} what you need help with.</span></div>}
        {hasExistingConversation && stage ? (
          <div className="chat-quote accepted-quote"><div><Info size={15} /> SAMPLE BOOKING</div><strong>Pipe leak repair</strong><span>Tuesday · 9:00 AM</span><b>₦17,000</b><small>Example inspection estimate: ₦19,500</small><button className="button button-outline button-small" onClick={onBook}>View sample journey <ArrowRight size={14} /></button></div>
        ) : hasExistingConversation && (
          <div className="chat-quote"><div><Sparkles size={15} /> CASE-STUDY QUOTE</div><strong>Pipe leak repair</strong><span>Tuesday · 9:00 AM</span><b>₦17,000</b><small>Example only · ₦15,000 labour + ₦2,000 call-out</small><button className="button button-primary button-small" onClick={onBook}>Continue sample journey <ArrowRight size={14} /></button></div>
        )}
        <div className="chat-composer-note"><Info size={14} /> Messages stay on this device until messaging is connected.</div>
        <form className="chat-composer" onSubmit={onSend}><button className="composer-attach" type="button" disabled title="Photo sharing is unavailable until cloud storage is connected" aria-label="Photo sharing unavailable until storage is configured"><Camera size={19} /></button><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write a message..." aria-label="Write a message" /><button className="send-button" type="submit" aria-label="Send message"><SendHorizontal size={17} /></button></form>
      </section>
      <aside className="chat-aside content-card"><span className="aside-illustration"><ShieldCheck size={23} /></span><h3>Before you book</h3><p>Agree on the service, time, and price in writing. If the scope changes, ask for a revised quote first.</p><div className="chat-aside-price"><small>Provider</small><strong>{provider.name}</strong><small>{provider.trade}</small></div><button className="text-link" onClick={onProvider}>View profile <ArrowRight size={14} /></button></aside>
    </div>
  )
}

function BookingsPage({ stage, onOpen, onBrowse, onHelp }: { stage: BookingStage | null; onOpen: () => void; onBrowse: () => void; onHelp: () => void }) {
  const [filter, setFilter] = useState('All')
  const bookingIsCompleted = stage === 'completed'
  const showBooking = Boolean(stage) && (filter === 'All' || (filter === 'Completed' ? bookingIsCompleted : filter === 'Upcoming' ? !bookingIsCompleted : false))
  return (
    <div className="bookings-page">
      <div className="page-intro"><div><div className="eyebrow">BOOKING PREVIEW</div><h2>Follow a sample job journey.</h2><p>This case-study flow is local to this browser and does not create a real booking.</p></div><button className="button button-primary" onClick={onBrowse}><Plus size={17} /> Find a pro</button></div>
      <div className="booking-filters">{['All', 'Upcoming', 'Completed'].map((tab) => <button key={tab} className={filter === tab ? 'filter-active' : ''} aria-pressed={filter === tab} onClick={() => setFilter(tab)}>{tab}{tab === 'All' ? ' bookings' : ''}<span>{tab === 'All' || (tab === 'Completed' && bookingIsCompleted) || (tab === 'Upcoming' && stage && !bookingIsCompleted) ? (stage ? '1' : '0') : '0'}</span></button>)}</div>
      {showBooking ? (
        <article className="booking-card">
          <div className="booking-top"><div><span className={`status-pill status-${stage}`}>{stage === 'completed' ? 'Completed' : stage === 'inspection' ? 'Needs your approval' : 'Confirmed'}</span><h3>Pipe leak repair</h3><p>Booking #PH-1042 · Femi Plumbing Pro</p></div><ProviderAvatar provider={getProvider('femi-plumbing')} /></div>
          <div className="booking-details"><span><CalendarDays size={16} /> Tuesday, 11 · 9:00 AM</span><span><MapPin size={16} /> Aba Road, Port Harcourt</span><span><CreditCard size={16} /> {stage === 'completed' ? '₦19,500 paid' : stage === 'inspection' ? 'Updated total: ₦19,500' : 'Original quote: ₦17,000'}</span></div>
          <div className="booking-card-bottom"><span><Info size={16} /> Sample journey only · no payment processed</span><button className="button button-primary button-small" onClick={onOpen}>{stage === 'completed' ? 'View summary' : 'View sample journey'} <ArrowRight size={15} /></button></div>
        </article>
      ) : (
        <div className="empty-bookings"><span className="empty-icon"><CalendarDays size={24} /></span><h3>{stage ? 'No bookings in this view.' : 'Your next great hire starts here.'}</h3><p>{stage ? 'Choose another booking filter or find a local provider to get started.' : 'Once you request a booking, its schedule and updates will show up here.'}</p><button className="button button-primary" onClick={onBrowse}>Browse local pros <ArrowRight size={15} /></button></div>
      )}
      <div className="booking-help"><CircleHelp size={17} /><span><strong>Need a hand?</strong> Find answers and learn how Fixr works.</span><button onClick={onHelp}>Help centre <ArrowRight size={14} /></button></div>
    </div>
  )
}

function MessagesPage({ conversationProviders, conversations, onOpen, onBrowse }: { conversationProviders: Provider[]; conversations: Record<string, ChatMessage[]>; onOpen: (providerId: string) => void; onBrowse: () => void }) {
  const [query, setQuery] = useState('')
  const filtered = conversationProviders.filter((provider) => provider.name.toLowerCase().includes(query.toLowerCase()))
  return <div className="messages-page"><div className="page-intro"><div><div className="eyebrow">YOUR CONVERSATIONS</div><h2>Good work starts with a chat.</h2><p>Talk details, share photos, and agree on the price before booking.</p></div><button className="button button-primary" onClick={onBrowse}><Plus size={16} /> New message</button></div><label className="conversation-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search conversations" aria-label="Search conversations" /></label>{filtered.length ? <div className="conversation-list">{filtered.map((provider) => { const latest = conversations[provider.id]?.at(-1); return <button key={provider.id} className="conversation-card" onClick={() => onOpen(provider.id)}><ProviderAvatar provider={provider} /><span className="conversation-copy"><strong>{provider.name} {provider.verified && <BadgeCheck className="verified-icon" size={15} fill="currentColor" />}</strong><small>{latest?.content ?? 'Your conversation is ready. Send a message to get started.'}</small><span className="conversation-tags">{provider.id === 'femi-plumbing' && <><i>Existing conversation</i><em>Quote sent</em></>}</span></span><span className="conversation-time">{latest?.time ?? 'New'}<ChevronRight size={16} /></span></button> })}</div> : <div className="empty-bookings"><span className="empty-icon"><MessagesSquare size={24} /></span><h3>{query ? 'No matching conversations.' : 'Start a conversation.'}</h3><p>{query ? 'Try another provider name.' : 'Choose a local provider to open a new, empty conversation.'}</p><button className="button button-primary" onClick={onBrowse}>Find a provider <ArrowRight size={15} /></button></div>}<div className="messages-footnote"><ShieldCheck size={16} /> Only Femi has an existing conversation. Messaging another pro starts a fresh thread.</div></div>
}

function DirectoryPage({ providersList, category, setCategory, searchValue, onSearchChange, sortOrder, setSortOrder, savedProviders, onSave, onProvider, onMessage, location, onLocation }: { providersList: Provider[]; category: string; setCategory: (value: string) => void; searchValue: string; onSearchChange: (value: string) => void; sortOrder: string; setSortOrder: (value: string) => void; savedProviders: string[]; onSave: (id: string) => void; onProvider: (id: string) => void; onMessage: (id: string) => void; location: string; onLocation: () => void }) {
  const filtered = providersList
    .filter((provider) => {
      const query = searchValue.trim().toLowerCase()
      const matchesQuery = !query || `${provider.name} ${provider.trade} ${provider.skills.join(' ')}`.toLowerCase().includes(query)
      const matchesCategory = category === 'All services' || provider.trade.toLowerCase().includes(category.toLowerCase()) || provider.skills.some((skill) => skill.toLowerCase().includes(category.toLowerCase()))
      const matchesLocation = provider.location.toLowerCase().includes(location.split(',')[0].toLowerCase())
      return matchesQuery && matchesCategory && matchesLocation
    })
    .sort((a, b) => sortOrder === 'name' ? a.name.localeCompare(b.name) : 0)
  return <div className="directory-page"><MarketplaceNotice /><div className="page-intro"><div><div className="eyebrow">LOCAL SERVICE PROFILES</div><h2>Find the right person for the job.</h2><p>Browse example profiles, compare listed skills, and start a conversation.</p></div><button className="button button-outline" onClick={onLocation}><MapPin size={15} /> {location}</button></div><div className="directory-toolbar"><label className="conversation-search"><Search size={17} /><input value={searchValue} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search a trade, skill, or provider" aria-label="Search local providers" /></label><label className="directory-select"><span>Service</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All services</option>{categories.map(({ name }) => <option key={name}>{name}</option>)}</select></label><label className="directory-select"><span>Sort by</span><select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}><option value="recommended">Recommended</option><option value="name">Name</option></select></label><span className="verification-note"><ShieldCheck size={15} /> Verification status not available</span></div><p className="results-count">{filtered.length} sample profile{filtered.length === 1 ? '' : 's'}</p>{filtered.length ? <div className="directory-grid">{filtered.map((provider) => <ProviderDirectoryCard key={provider.id} provider={provider} saved={savedProviders.includes(provider.id)} onSave={() => onSave(provider.id)} onProfile={() => onProvider(provider.id)} onMessage={() => onMessage(provider.id)} />)}</div> : <div className="empty-bookings"><span className="empty-icon"><Search size={23} /></span><h3>No matching profiles.</h3><p>Adjust your search or clear the service filter to browse all sample listings.</p><button className="button button-outline" onClick={() => { onSearchChange(''); setCategory('All services') }}>Clear filters</button></div>}</div>
}

function ProviderDirectoryCard({ provider, saved, onSave, onProfile, onMessage }: { provider: Provider; saved: boolean; onSave: () => void; onProfile: () => void; onMessage: () => void }) {
  return <article className="directory-card"><button className="directory-photo" onClick={onProfile} aria-label={`View ${provider.name} sample profile`}><img src={provider.cover} alt="" loading="lazy" /><span className="directory-trade">{provider.trade}</span></button><button className="directory-bookmark" aria-label={saved ? `Remove ${provider.name} from saved providers` : `Save ${provider.name}`} aria-pressed={saved} onClick={onSave}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'} /></button><div className="directory-card-body"><button className="directory-name" onClick={onProfile}>{provider.name}</button><span className="directory-location"><MapPin size={13} /> Example area: {provider.location}</span><div className="directory-score"><span>Illustrative profile</span><i /><span>Not verified</span></div><p>{provider.description}</p><div className="directory-actions"><button className="button button-outline button-small" onClick={onProfile}>View profile</button><button className="button button-primary button-small" onClick={onMessage}><MessageCircle size={14} /> New sample chat</button></div></div></article>
}

function SavedPage({ savedProviders, onBrowse, onProvider, onMessage, onRemove }: { savedProviders: Provider[]; onBrowse: () => void; onProvider: (id: string) => void; onMessage: (id: string) => void; onRemove: (id: string) => void }) {
  return <div className="saved-page"><div className="page-intro"><div><div className="eyebrow">YOUR SHORTLIST</div><h2>Providers you’ve saved.</h2><p>Keep useful profiles close while you compare your options.</p></div><button className="button button-outline" onClick={onBrowse}><Search size={15} /> Explore providers</button></div>{savedProviders.length ? <div className="directory-grid">{savedProviders.map((provider) => <ProviderDirectoryCard key={provider.id} provider={provider} saved onSave={() => onRemove(provider.id)} onProfile={() => onProvider(provider.id)} onMessage={() => onMessage(provider.id)} />)}</div> : <div className="empty-bookings"><span className="empty-icon"><Bookmark size={24} /></span><h3>Your shortlist is ready when you are.</h3><p>Save a provider from their profile, then come back here to compare.</p><button className="button button-primary" onClick={onBrowse}>Browse providers <ArrowRight size={15} /></button></div>}</div>
}

function NotificationsPage({ stage, conversationCount, onOpenBooking, onOpenMessages }: { stage: BookingStage | null; conversationCount: number; onOpenBooking: () => void; onOpenMessages: () => void }) {
  return <div className="notifications-page"><div className="page-intro"><div><div className="eyebrow">UPDATES THAT MATTER</div><h2>Notifications</h2><p>Keep up with your messages and scheduled work.</p></div></div><div className="notification-list">{stage && <button className="notification-item" onClick={onOpenBooking}><span className="notification-icon"><CalendarDays size={18} /></span><span><strong>Case-study booking · {stage === 'completed' ? 'Job completed' : stage === 'inspection' ? 'Price approval needed' : 'Booking confirmed'}</strong><small>Femi Plumbing Pro · Illustrative journey</small></span><ChevronRight size={17} /></button>}<button className="notification-item" onClick={onOpenMessages}><span className="notification-icon notification-chat"><MessagesSquare size={18} /></span><span><strong>Messages from your providers</strong><small>{conversationCount} conversation{conversationCount === 1 ? '' : 's'} available on this device</small></span><ChevronRight size={17} /></button>{!stage && !conversationCount && <div className="notification-empty"><Bell size={20} /><strong>You’re all caught up.</strong><span>Booking and message updates will appear here.</span></div>}</div></div>
}

function HelpPage({ onAccount, onBrowse }: { onAccount: () => void; onBrowse: () => void }) {
  const topics = [
    { question: 'How do I find the right provider?', answer: 'Search by service or skill, open a provider profile to review the details, then message them about your job before booking.' },
    { question: 'When should I approve a quote?', answer: 'Agree on the service, schedule, and price before work begins. If the scope changes, ask for a revised quote and approve the new total before proceeding.' },
    { question: 'How do I keep track of a job?', answer: 'Open Bookings to review the appointment and updates. You can message the provider from the booking page.' },
    { question: 'Can I change or cancel a booking?', answer: 'Contact the provider in your Fixr conversation first. A connected account and booking backend are required to update or cancel a live booking.' },
    { question: 'How do I update my profile?', answer: 'Sign in to your account to manage the profile information associated with it.' },
  ]
  return <div className="help-page"><div className="page-intro"><div><div className="eyebrow">HELP &amp; GUIDANCE</div><h2>How can we help?</h2><p>Quick answers to common questions about finding local services.</p></div></div><label className="conversation-search help-search"><Search size={17} /><input placeholder="Search help topics" aria-label="Search help topics" onChange={(event) => { const query = event.target.value.toLowerCase(); document.querySelectorAll<HTMLDetailsElement>('.help-topic').forEach((item) => { item.hidden = !item.innerText.toLowerCase().includes(query) }) }} /></label><div className="help-topic-list">{topics.map((topic) => <details className="help-topic" key={topic.question}><summary>{topic.question}<ChevronDown size={16} /></summary><p>{topic.answer}</p></details>)}</div><div className="help-contact"><span><CircleHelp size={20} /></span><div><strong>Still need help?</strong><small>Check your account status or browse available local providers.</small></div><button className="button button-outline button-small" onClick={onAccount}>Account</button><button className="button button-primary button-small" onClick={onBrowse}>Find a pro</button></div></div>
}

function AboutPage({ onBrowse, onJoin }: { onBrowse: () => void; onJoin: () => void }) {
  return <div className="about-page"><section className="about-hero"><span className="eyebrow">A BETTER WAY TO GET THINGS DONE</span><h2>Good work starts with trust.</h2><p>Fixr brings people who need home services together with local professionals. Compare details, agree on the work, and keep the conversation clear from the first message.</p><div><button className="button button-primary" onClick={onBrowse}>Explore local providers <ArrowRight size={15} /></button><button className="button button-outline" onClick={onJoin}>Join as a provider</button></div></section><div className="about-principles"><article><span><Search size={20} /></span><h3>Choose with context</h3><p>Compare services, location, availability, and provider profiles before you reach out.</p></article><article><span><MessagesSquare size={20} /></span><h3>Agree before work</h3><p>Keep job details and any price changes in writing before the work moves forward.</p></article><article><span><ShieldCheck size={20} /></span><h3>Make decisions clearly</h3><p>See what is included and ask questions before making a booking decision.</p></article></div><p className="about-disclosure"><Info size={15} /> Provider verification and payment-protection services must be configured and operated before Fixr can make those guarantees.</p></div>
}

function PrivacyPage() {
  return <div className="privacy-page"><div className="page-intro"><div><div className="eyebrow">YOUR INFORMATION</div><h2>Privacy &amp; safety</h2><p>Clear controls for your account and the information you share.</p></div></div><section className="content-card privacy-content"><div><LockKeyhole size={19} /><span><strong>Account information</strong><p>Account details are managed by the configured authentication provider. Do not enter real personal data until the Fixr backend has been configured.</p></span></div><div><MessagesSquare size={19} /><span><strong>Conversations</strong><p>Keep sensitive information and payment details out of provider messages. Share only information needed to arrange the work.</p></span></div><div><CreditCard size={19} /><span><strong>Payments</strong><p>Online payment processing has not been enabled. No payment is taken by this website.</p></span></div><div><Globe2 size={19} /><span><strong>Images</strong><p>Provider profile and portfolio imagery is sourced from Unsplash and is illustrative, not verified evidence of a provider’s work.</p></span></div></section></div>
}

function AccountPage({ onBrowse, user, error, message, loading, onSubmit, onSignOut }: { onBrowse: () => void; user: { id: string; email?: string } | null; error: string; message: string; loading: boolean; onSubmit: (event: FormEvent<HTMLFormElement>, mode: 'sign-in' | 'sign-up' | 'reset', fullName?: string) => void; onSignOut: () => void }) {
  const [mode, setMode] = useState<'sign-in' | 'sign-up' | 'reset'>('sign-in')
  const [fullName, setFullName] = useState('')
  if (user) return <div className="account-page"><div className="page-intro"><div><div className="eyebrow">YOUR FIXR ACCOUNT</div><h2>Account details</h2><p>Signed in and ready to browse.</p></div></div><section className="content-card signed-in-card"><span className="account-check"><Check size={20} /></span><div><strong>{user.email}</strong><small>Your profile is connected to your account.</small></div><button className="button button-outline" onClick={onSignOut}>Sign out</button></section><button className="button button-primary" onClick={onBrowse}>Browse providers <ArrowRight size={15} /></button></div>
  return <div className="account-page"><div className="page-intro"><div><div className="eyebrow">YOUR FIXR ACCOUNT</div><h2>{mode === 'sign-up' ? 'Create your account.' : mode === 'reset' ? 'Reset your password.' : 'Welcome back.'}</h2><p>{mode === 'sign-up' ? 'Create an account to keep your Fixr activity connected.' : mode === 'reset' ? 'We’ll email you a secure password reset link.' : 'Sign in to continue to your account.'}</p></div></div><form className="content-card auth-form" onSubmit={(event) => onSubmit(event, mode, fullName)}><span className="auth-icon"><LockKeyhole size={22} /></span>{mode === 'sign-up' && <label>Full name<input required minLength={2} value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" placeholder="Your name" /></label>}<label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>{mode !== 'reset' && <label>Password<input name="password" type="password" required minLength={8} autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} placeholder="At least 8 characters" /></label>}{error && <p className="form-message form-error" role="alert">{error}</p>}{message && <p className="form-message form-success" role="status">{message}</p>}<button className="button button-primary button-block" type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'} <ArrowRight size={15} /></button><div className="auth-links">{mode === 'sign-in' ? <><button type="button" onClick={() => setMode('sign-up')}>Create an account</button><button type="button" onClick={() => setMode('reset')}>Forgot password?</button></> : <button type="button" onClick={() => setMode('sign-in')}>Back to sign in</button>}</div><p className="auth-setup"><Info size={15} /> {isSupabaseConfigured ? 'Your account is secured by Supabase Auth.' : 'Account creation is ready once the Supabase project keys are added to .env.'}</p></form></div>
}

function ProviderJoinPage({ onBack, onAccount, user, error, loading, onSubmit }: { onBack: () => void; onAccount: () => void; user: { id: string; email?: string } | null; error: string; loading: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <div className="join-page"><div className="page-intro"><div><div className="eyebrow">FOR LOCAL PROFESSIONALS</div><h2>Grow your service business.</h2><p>Build a provider profile and connect with nearby customers.</p></div><button className="button button-outline" onClick={onBack}><ArrowLeft size={15} /> Back</button></div><div className="join-columns"><form className="content-card provider-application" onSubmit={onSubmit}><h3>Provider application</h3><p>Tell us a little about your service. Sign in first so the application can be linked to your account.</p><label>Business or display name<input name="business_name" required minLength={2} placeholder="How customers know your business" /></label><label>Service category<select name="trade" required defaultValue=""><option value="" disabled>Choose your main service</option>{categories.map(({ name }) => <option key={name}>{name}</option>)}</select></label><label>Your service area<input name="location" required placeholder="City, state" /></label><label>What kind of work do you do?<textarea name="description" rows={4} required minLength={20} placeholder="Describe your services and experience" /></label>{error && <p className="form-message form-error" role="alert">{error}</p>}<button className="button button-primary" type="submit" disabled={!user || loading}><SendHorizontal size={15} /> {loading ? 'Submitting…' : 'Submit application'}</button>{!user && <button className="text-link" type="button" onClick={onAccount}>Sign in to continue <ArrowRight size={14} /></button>}</form><aside className="join-benefits content-card"><span className="aside-illustration"><UserRound size={22} /></span><h3>Keep your profile yours.</h3><p>Provider listings belong to the professionals who maintain them. Your profile won’t go public until verification and approval are complete.</p><div className="join-checks"><span><Check size={14} /> Share your service area</span><span><Check size={14} /> Add relevant skills</span><span><Check size={14} /> Respond to customer enquiries</span></div><p className="privacy-note"><ShieldCheck size={14} /> Applications require a signed-in account and a configured backend.</p></aside></div></div>
}

function TrackingPage({ stage, onArrive, onApprove, onChat, onReceipt }: { stage: BookingStage; onArrive: () => void; onApprove: () => void; onChat: () => void; onReceipt: () => void }) {
  const isInspection = stage === 'inspection'
  const isComplete = stage === 'completed'
  return (
    <div className="tracking-page">
      <div className="tracking-top"><div><div className="eyebrow">CASE-STUDY PREVIEW · NO LIVE BOOKING</div><h2>{isComplete ? 'Sample journey complete.' : isInspection ? 'Review the sample price change.' : 'Explore the booking flow.'}</h2><p>This is an interactive example saved on this device. No provider is notified and no payment is made.</p></div><span className={`status-pill status-${stage}`}>{isComplete ? 'Preview complete' : isInspection ? 'Sample price change' : 'Preview'}</span></div>
      <div className="tracking-columns">
        <div className="tracking-primary">
          <section className="content-card journey-card">
            <div className="journey-heading"><div><span className="eyebrow">JOB PROGRESS</span><h3>Pipe leak repair</h3></div><button className="text-link" onClick={onChat}><MessageCircle size={15} /> Message Femi</button></div>
            <div className="journey-steps">
              <div className="journey-step done"><span><Check size={14} /></span><div><strong>Booking confirmed</strong><small>Tuesday · 9:00 AM</small></div></div>
              <div className={`journey-step${stage !== 'confirmed' ? ' done' : ' current'}`}><span>{stage !== 'confirmed' ? <Check size={14} /> : <Clock3 size={14} />}</span><div><strong>Femi arrived &amp; inspected</strong><small>{stage === 'confirmed' ? 'Next step' : 'Scope reviewed on site'}</small></div></div>
              <div className={`journey-step${isComplete ? ' done' : isInspection ? ' current' : ''}`}><span>{isComplete ? <Check size={14} /> : <Wrench size={14} />}</span><div><strong>Repair and price approval</strong><small>{isComplete ? 'Completed today' : isInspection ? 'Needs your approval' : 'Waiting for arrival'}</small></div></div>
              <div className={`journey-step${isComplete ? ' done' : ''}`}><span>{isComplete ? <Check size={14} /> : <Info size={14} />}</span><div><strong>Preview summary</strong><small>{isComplete ? 'Example flow reached the end' : 'No payment is processed'}</small></div></div>
            </div>
          </section>
          {isInspection && <section className="inspection-card"><div className="inspection-head"><span className="inspection-icon"><Plus size={18} /></span><div><strong>Example price change</strong><small>Sample scenario: an extra part is needed.</small></div><span className="needs-approval">PREVIEW</span></div><p className="inspection-note">“The joint is worn and the shut-off valve is corroded. Replacing the valve now helps prevent another leak.”</p><div className="price-lines"><span>Labour (example)<strong>₦15,000</strong></span><span>Call-out fee<strong>₦2,000</strong></span><span className="extra-line">Shut-off valve (example)<strong>+ ₦2,500</strong></span><span className="total-line">Example total<strong>₦19,500</strong></span></div><div className="approval-actions"><button className="button button-outline" onClick={onChat}>Ask a sample question</button><button className="button button-primary" onClick={onApprove}>Continue preview <ArrowRight size={15} /></button></div></section>}
          {stage === 'confirmed' && <section className="arrival-card"><div className="arrival-icon"><MapPin size={19} /></div><div><strong>Example provider arrival</strong><small>Illustrative status · no live tracking</small></div><span className="arrival-live"><i /> PREVIEW</span><button className="button button-outline button-small" onClick={onArrive}>Continue sample journey <ArrowRight size={14} /></button></section>}
          {isComplete && <button className="button button-primary" onClick={onReceipt}><ReceiptText size={16} /> View sample summary</button>}
        </div>
        <aside className="tracking-aside">
          <div className="content-card tracking-pro-card"><span className="eyebrow">CASE-STUDY PROVIDER</span><div className="tracking-pro"><ProviderAvatar provider={getProvider('femi-plumbing')} /><span><strong>Femi Plumbing Pro</strong><small>Illustrative booking journey</small></span></div><div className="tracking-address"><MapPin size={15} /><span><strong>Sample service address</strong><small>Aba Road, Port Harcourt</small></span></div><div className="tracking-address"><CalendarDays size={15} /><span><strong>Sample appointment</strong><small>Tuesday · 9:00 AM</small></span></div><button className="button button-outline button-block" onClick={onChat}><MessageCircle size={16} /> Message your pro</button></div>
          <div className="protected-note protected-note-large"><Info size={18} /><span><strong>No live booking or payment service</strong><small>All statuses and costs here are sample content only.</small></span></div>
        </aside>
      </div>
    </div>
  )
}

function CompletePage({ reviewSubmitted, onReview, onReceipt, onHome }: { reviewSubmitted: boolean; onReview: () => void; onReceipt: () => void; onHome: () => void }) {
  return <div className="complete-page"><div className="complete-banner"><span className="complete-check"><Check size={29} /></span><div><span className="eyebrow">CASE-STUDY PREVIEW</span><h2>Journey complete.</h2><p>This is the sample Fixr flow. No real job was completed and no payment was made.</p></div><span className="completion-confetti">✦</span></div><div className="complete-grid"><section className="content-card completion-summary"><div className="completion-pro"><ProviderAvatar provider={getProvider('femi-plumbing')} /><span><strong>Femi Plumbing Pro</strong><small>Illustrative pipe leak repair</small></span><span className="status-pill status-completed">Preview</span></div><div className="before-after"><div><span className="photo-placeholder photo-before"><Wrench size={24} /></span><small>Before · sample</small></div><ArrowRight size={17} /><div><span className="photo-placeholder photo-after"><Check size={24} /></span><small>After · sample</small></div></div><div className="price-lines completion-prices"><span>Labour<strong>₦15,000</strong></span><span>Call-out fee<strong>₦2,000</strong></span><span>Shut-off valve<strong>₦2,500</strong></span><span className="total-line">Sample total<strong>₦19,500</strong></span></div><p className="archive-note"><Info size={15} /> Case-study content is stored only in this browser.</p><div className="completion-actions"><button className="button button-outline" onClick={onReceipt}><ReceiptText size={16} /> View sample summary</button>{!reviewSubmitted && <button className="button button-primary" onClick={onReview}><Star size={15} /> Leave sample feedback</button>}</div></section><aside className="content-card rate-aside"><span className="aside-illustration"><Star size={22} /></span><h3>{reviewSubmitted ? 'Thanks for sharing.' : 'Try the feedback flow.'}</h3><p>{reviewSubmitted ? 'Your review is stored in this browser only.' : 'Review functionality will connect to completed jobs once the booking backend is configured.'}</p>{reviewSubmitted ? <span className="review-submitted"><Check size={15} /> Saved on this device</span> : <button className="button button-primary button-block" onClick={onReview}>Rate this experience <ArrowRight size={15} /></button>}</aside></div><button className="button button-quiet" onClick={onHome}><ArrowLeft size={15} /> Back to home</button></div>
}

function ReviewPage({ rating, setRating, review, setReview, onSubmit }: { rating: number; setRating: (value: number) => void; review: string; setReview: (value: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <div className="review-page"><div className="page-intro"><div><div className="eyebrow">CASE-STUDY PREVIEW</div><h2>How did Femi do?</h2><p>Try the review flow using sample booking details.</p></div></div><form className="content-card review-form" onSubmit={onSubmit}><div className="review-provider"><ProviderAvatar provider={getProvider('femi-plumbing')} /><span><strong>Femi Plumbing Pro</strong><small>Illustrative pipe leak repair</small></span></div><label className="rating-label">Your rating</label><div className="rating-picker" role="radiogroup" aria-label="Choose a rating">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} star${value === 1 ? '' : 's'}`} className={value <= rating ? 'star-selected' : ''} onClick={() => setRating(value)}><Star size={32} fill={value <= rating ? 'currentColor' : 'none'} /></button>)}</div><div className="review-tags"><span className="eyebrow">WHAT STOOD OUT?</span><div>{['On time', 'Professional', 'Fair price', 'Cleaned up'].map((tag) => <button type="button" key={tag} onClick={(event) => event.currentTarget.classList.toggle('tag-selected')}>{tag}</button>)}</div></div><label htmlFor="review-message" className="rating-label">Write a review</label><textarea id="review-message" value={review} onChange={(event) => setReview(event.target.value)} placeholder="Share feedback about this sample journey." rows={5} /><p className="review-disclosure"><Info size={15} /> Sample feedback is saved only in this browser and does not appear publicly.</p><button className="button button-primary" type="submit">Save sample review <ArrowRight size={16} /></button></form></div>
}

function ReceiptPage({ onBack, onDownload }: { onBack: () => void; onDownload: () => void }) {
  return <div className="receipt-page"><div className="page-intro"><div><div className="eyebrow">CASE-STUDY PREVIEW</div><h2>Sample cost summary</h2><p>Illustrative job costs from the case-study flow.</p></div><button className="button button-outline" onClick={onBack}><ArrowLeft size={15} /> Back</button></div><section className="content-card receipt-card"><div className="receipt-success"><span><Info size={18} /></span><h3>No payment was made</h3><p>This printable summary is not a receipt or proof of payment.</p></div><div className="receipt-meta receipt-service"><span>Provider<strong>Femi Plumbing Pro (sample)</strong></span><span>Service<strong>Pipe leak repair (sample)</strong></span><span>Area<strong>Port Harcourt (example)</strong></span></div><div className="price-lines receipt-prices"><span>Labour<strong>₦15,000</strong></span><span>Call-out fee<strong>₦2,000</strong></span><span>Shut-off valve<strong>₦2,500</strong></span><span className="total-line">Example total<strong>₦19,500</strong></span></div><div className="receipt-released"><Info size={18} /><span><strong>Sample data only</strong><small>No provider, bank, or payment service was contacted.</small></span></div><button className="button button-primary" onClick={onDownload}><FileText size={16} /> Print or save summary</button><p className="receipt-demo-note">A live receipt requires a connected booking and payment backend.</p></section></div>
}

function SettingsPage({ onReset, savedCount, theme, onToggleTheme, onAccount, onSaved, onPrivacy, onHelp, onAbout, onProviderJoin }: { onReset: () => void; savedCount: number; theme: 'light' | 'dark'; onToggleTheme: () => void; onAccount: () => void; onSaved: () => void; onPrivacy: () => void; onHelp: () => void; onAbout: () => void; onProviderJoin: () => void }) {
  return <div className="settings-page"><div className="page-intro"><div><div className="eyebrow">MAKE FIXR YOURS</div><h2>Settings</h2><p>Manage your account, preferences, and saved providers.</p></div></div><section className="settings-grid"><article className="content-card settings-section"><h3>Appearance</h3><div className="settings-action-row"><span className="setting-icon">{theme === 'dark' ? <Moon /> : <Sun />}</span><span><strong>Dark mode</strong><small>Choose a comfortable theme for this device.</small></span><button className="theme-control settings-theme-control" role="switch" aria-checked={theme === 'dark'} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={onToggleTheme}><span className="theme-switch-track"><Sun size={13} /><span className="theme-switch-thumb" /><Moon size={13} /></span><span className="theme-control-label">{theme === 'dark' ? 'Dark' : 'Light'}</span></button></div></article><article className="content-card settings-section"><h3>Account</h3><button className="settings-action-row" onClick={onAccount}><span className="setting-icon"><UserRound /></span><span><strong>Sign in or manage account</strong><small>Connect a Supabase account when configured.</small></span><ChevronRight size={16} /></button><button className="settings-action-row" onClick={onProviderJoin}><span className="setting-icon"><Wrench /></span><span><strong>Join as a provider</strong><small>Submit a listing for review.</small></span><ChevronRight size={16} /></button></article><article className="content-card settings-section"><h3>Your activity</h3><button className="settings-action-row" onClick={onSaved}><span className="setting-icon"><Bookmark /></span><span><strong>Saved providers</strong><small>{savedCount} saved provider{savedCount === 1 ? '' : 's'} on this device.</small></span><ChevronRight size={16} /></button></article><article className="content-card settings-section"><h3>Privacy &amp; support</h3><button className="settings-action-row" onClick={onPrivacy}><span className="setting-icon"><ShieldCheck /></span><span><strong>Privacy &amp; safety</strong><small>Learn what this site does and does not provide.</small></span><ChevronRight size={16} /></button><button className="settings-action-row" onClick={onHelp}><span className="setting-icon"><CircleHelp /></span><span><strong>Help centre</strong><small>Answers to common questions.</small></span><ChevronRight size={16} /></button><button className="settings-action-row" onClick={onAbout}><span className="setting-icon"><Info /></span><span><strong>About Fixr</strong><small>Learn about the marketplace and its current status.</small></span><ChevronRight size={16} /></button></article><article className="content-card settings-section settings-clear"><h3>Clear this device</h3><p>Remove Fixr’s locally saved preferences, shortlist, and case-study progress from this browser.</p><button className="button button-outline" onClick={onReset}><ArrowDownLeft size={16} /> Clear browser data</button></article></section><p className="privacy-note"><Info size={15} /> Provider discovery uses illustrative sample listings until a live marketplace backend is connected. No payment is processed by Fixr.</p></div>
}

export default App
