// The one icon registry. Every icon in the product is looked up here by meaning, so
// "inbox" is the same glyph in the nav, on the landing page and in empty states.
// This is the only file that imports lucide-react; everything else uses <Icon name="…" />.
import {
  ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BarChart3, Bell, Building2, CalendarDays, Clock3, Video, ChevronLeft, Check, ChevronDown, ChevronRight,
  Circle, CircleAlert, CircleCheck, CircleDashed, CircleDot, Cloud, Command, Copy, CornerDownLeft, CreditCard, Download,
  FileSpreadsheet, FileText, FileUp, Flame, Gauge, Globe, Hand, Handshake, Hash, Home, Inbox, Info, KanbanSquare, KeyRound,
  Loader2, Lock, Mail, MailCheck, Maximize2, Megaphone, Menu, MessageSquare, Minus, Moon, Pause, PenLine, Play, PlugZap, Plus,
  Printer, Radar, Repeat2, Rocket, RotateCcw, Search, Send, Settings, ShieldAlert, ShieldCheck, Sparkles, Square, SquareTerminal,
  Stamp, Sun, Target, LogOut, Ban, Phone, AtSign, Archive, StickyNote, Tag, Upload, TrendingUp, User, Users, Vault, Wallet, Webhook, Workflow, X, Zap, type LucideIcon,
} from "lucide-react";

export const icons = {
  // ── Product concepts (one meaning each) ──
  inbox: Inbox,
  campaign: Megaphone,
  people: Users,
  leads: Flame,
  research: Globe,
  send: Send,
  reply: MessageSquare,
  approve: Stamp,
  budget: Wallet,
  shield: ShieldCheck,
  "shield-alert": ShieldAlert,
  export: Download,
  integrations: PlugZap,
  "deal-room": Vault,
  "pitch-lab": BarChart3,
  agent: SquareTerminal,
  settings: Settings,
  billing: CreditCard,
  canvas: Workflow,
  report: FileText,
  draft: Sparkles,
  volume: Gauge,
  control: Hand,
  followup: Repeat2,
  upgrade: Zap,
  notify: Bell,
  key: KeyRound,
  user: User,

  // ── Files ──
  file: FileText,
  "file-sheet": FileSpreadsheet,
  "file-up": FileUp,
  print: Printer,

  // ── Status ──
  success: CircleCheck,
  alert: CircleAlert,
  info: Info,
  sample: CircleDashed,
  unsaved: CircleDot,
  circle: Circle,
  loader: Loader2,
  lock: Lock,
  sealed: Stamp,

  // ── Actions & UI ──
  check: Check,
  x: X,
  plus: Plus,
  minus: Minus,
  search: Search,
  command: Command,
  copy: Copy,
  enter: CornerDownLeft,
  pause: Pause,
  play: Play,
  pen: PenLine,
  retry: RotateCcw,
  menu: Menu,
  expand: Maximize2,
  moon: Moon,
  sun: Sun,
  mail: Mail,
  "mail-check": MailCheck,
  "chevron-down": ChevronDown,
  "chevron-right": ChevronRight,
  "chevron-left": ChevronLeft,
  calendar: CalendarDays,
  clock: Clock3,
  video: Video,
  stop: Square,
  "arrow-right": ArrowRight,
  "arrow-left": ArrowLeft,
  "arrow-up": ArrowUp,
  "arrow-up-right": ArrowUpRight,
  "arrow-down-right": ArrowDownRight,

  // ── Goals & places (agent suggestions, canvas) ──
  raise: TrendingUp,
  home: Home,
  company: Building2,
  partners: Handshake,
  launch: Rocket,
  target: Target,
  radar: Radar,

  // ── Neutral glyphs for integrations without an allowed brand mark ──
  cloud: Cloud,
  hash: Hash,
  kanban: KanbanSquare,
  webhook: Webhook,

  // ── Account and sending ──
  logout: LogOut,
  block: Ban,
  phone: Phone,
  "at-sign": AtSign,
  archive: Archive,
  note: StickyNote,
  tag: Tag,
  upload: Upload,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
