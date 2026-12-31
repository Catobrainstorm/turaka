import type { Draft, Mannequin, Order, Product, Taste, TemplateId } from '../domain/schema';
import { productById, products } from '../domain/catalog';
import { templateById } from '../domain/templates';
import { paymentMethods, resolveLines, totals, type ReadyLine } from './checkout';
import { bodyOf, closestSize } from './fit';
import { money } from './money';
import { hasTaste, recommend } from './recommend';
import { HOLD_TEXT } from './review';
import { filtersFromParams, paramsFromFilters, searchProducts } from './search';
import { priceBands } from '../domain/taste';

/** Turaka Guide answers from rules on this device. It has no AI model and says so in the interface. */
export type TourId = 'create' | 'fitting' | 'checkout';
export type GuideAction = { label: string } & ({ to: string } | { tour: TourId } | { ask: string } | { support: true });
export interface GuideReply { text: string; steps?: string[]; products?: { product: Product; reason: string | null }[]; actions?: GuideAction[] }

export interface GuideContext {
  path: string;
  taste: Taste;
  mannequin: Mannequin;
  lines: ReadyLine[];
  orders: Order[];
  product?: Product;
  /** The template open in the studio, if any. */
  studio?: TemplateId;
}

interface AppBits { taste: Taste; mannequin: Mannequin; basket: Parameters<typeof resolveLines>[0]; drafts: Record<string, Draft>; orders: Order[] }
export function contextOf(path: string, search: string, s: AppBits): GuideContext {
  const q = new URLSearchParams(search);
  const id = /^\/product\/([^/]+)/.exec(path)?.[1];
  const studio = path === '/create'
    ? s.drafts[q.get('draft') ?? '']?.design.templateId ?? productById.get(q.get('from') ?? '')?.design.templateId ?? (templateById[q.get('template') as TemplateId]?.id)
    : undefined;
  return { path, taste: s.taste, mannequin: s.mannequin, lines: resolveLines(s.basket, s.drafts), orders: s.orders, product: id ? productById.get(id) : undefined, studio };
}

export interface TourStep { title: string; text: string; target?: string }
export const TOURS: Record<TourId, { name: string; steps: TourStep[] }> = {
  create: { name: 'Create walkthrough', steps: [
    { title: 'Look around it', text: 'Use Front, Back and Side to turn a 3D model, or drag it. The + and − buttons zoom. Items without a model show a drawing instead.', target: '.studio-stage' },
    { title: 'Change the shape', text: 'Shape holds the cut, the options and the measurements. The price updates as you go.', target: '[data-tour=shape]' },
    { title: 'Change the colour', text: 'Colour is where you pick a part, then its material, colour, gradient and pattern.', target: '[data-tour=surface]' },
    { title: 'Check the cost', text: 'Maker & cost lists every charge, warns you if something can’t be made, and suggests cheaper or faster options.', target: '[data-tour=maker]' },
    { title: 'Compare, then keep it', text: 'Switch between Yours, Original and Both at any time. When you’re happy, pick a size and add it to your basket.', target: '.studio-buy' },
  ] },
  fitting: { name: 'Fitting room walkthrough', steps: [
    { title: 'Pick a size to try', text: 'The notes under the sizes say where the hem lands and how the size compares with the mannequin.', target: '[data-tour=fit-size]' },
    { title: 'Compare two versions', text: 'Put another size beside it. For a design you’ve changed, you can compare it with the original.', target: '[data-tour=fit-compare]' },
    { title: 'Set the mannequin', text: 'It starts with made-up defaults. Change the height, tone or measurements only if you want to. They stay on this device and you can delete them.', target: '[data-tour=fit-body]' },
    { title: 'Keep your size', text: 'Your chosen size is carried back when you close. This is a drawing, so treat it as a rough idea and not a real fitting.', target: '.fit-stage' },
  ] },
  checkout: { name: 'Checkout walkthrough', steps: [
    { title: 'Choose delivery', text: 'Standard, express or a free pickup point. The total updates straight away.', target: '[data-tour=delivery]' },
    { title: 'Pick a pretend payment', text: 'One option succeeds. The others show what a failed payment looks like. There are no card fields.', target: '[data-tour=payment]' },
    { title: 'Check and pay (demo)', text: 'You’ll get a demo order reference. No money moves and nothing ships.', target: '.checkout-side' },
  ] },
};

const has = (t: string, re: RegExp) => re.test(t);

// Everyday words for things the catalog names differently.
const SAME: Record<string, string> = {
  party: 'parties', parties: 'parties', wedding: 'weddings', gym: 'sport', running: 'runner', school: 'campus', university: 'campus', concert: 'music', holiday: 'travel', trip: 'travel',
  shoe: 'footwear', shoes: 'footwear', trainers: 'sneakers', jewellery: 'jewelry', clothes: 'clothing', pants: 'trousers', tshirt: 'tee', purse: 'bag', handbag: 'bag', blue: 'indigo', navy: 'indigo', furniture: 'home',
};
const STOP = new Set('the and for with that this some something anything one ones can could would please show find get want need like looking look give recommend recommendation recommendations suggest suggestion suggestions about from under below less than over more around cheaper cheap budget max most dollars usd you your have any are what which who gift present buy shop shopping wear myself nice good best new item items product products thing things turaka'.split(' '));
const blank = () => filtersFromParams(new URLSearchParams());

export function maxPrice(text: string): number | null {
  const m = /(?:under|below|less than|up to|max(?:imum)?|within|cheaper than)\s*(?:of\s*)?\$?\s*(\d{1,5})/i.exec(text);
  return m ? Number(m[1]) : null;
}

/** Words in the request that match something in the catalog. Anything else is ignored rather than guessed at. */
export function catalogWords(text: string): string[] {
  const words = text.toLowerCase().replace(/t-shirt/g, 'tshirt').split(/[^a-z]+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => SAME[w] ?? w);
  const known = (w: string) => searchProducts(products, { ...blank(), q: w }, NO_TASTE, []).length > 0;
  return [...new Set(words.flatMap((w) => (known(w) ? [w] : [w.replace(/es$/, ''), w.replace(/s$/, '')].filter((x) => x !== w && x.length > 2 && known(x)).slice(0, 1))))];
}
const NO_TASTE: Taste = { palettes: [], patterns: [], aesthetics: [], categories: [], interests: [], prices: [], fits: [] };

function pick(text: string, c: GuideContext): GuideReply {
  const cap = maxPrice(text);
  const words = catalogWords(text);
  const inCap = (p: Product) => (cap === null || p.price <= cap) && p.stock > 0 && p.id !== c.product?.id;
  let used = words;
  let hits = searchProducts(products, { ...blank(), q: used.join(' ') }, c.taste, []).filter((x) => inCap(x.product));
  while (!hits.length && used.length > 1) { used = used.slice(0, -1); hits = searchProducts(products, { ...blank(), q: used.join(' ') }, c.taste, []).filter((x) => inCap(x.product)); }
  const limit = cap === null ? '' : ` at ${money(cap)} or less`;
  const bands = cap === null ? [] : priceBands.filter((b) => b.max <= cap).map((b) => b.id);
  const query = paramsFromFilters({ ...blank(), q: used.join(' '), prices: bands }).toString();
  const link = `/discover${query && `?${query}`}`;
  if (!hits.length) return { text: `I found nothing${used.length ? ` for “${used.join(' ')}”` : ''}${limit}. You could raise the limit, or design your own.`, actions: [{ label: 'Browse everything', to: '/discover' }, { label: 'Design one', to: '/create' }] };
  const why = used.length ? `These match “${used.join(' ')}”${limit}.` : hasTaste(c.taste) ? `Based on your taste${limit ? `,${limit}` : ''}.` : `Our newest${limit}. Take the taste quiz and I can be more personal.`;
  const missed = used.length < words.length ? ` Nothing matched “${words.slice(used.length).join(' ')}” as well.` : '';
  return { text: why + missed, products: hits.slice(0, 3).map(({ product, reason }) => ({ product, reason })), actions: [{ label: query ? 'See more like these' : 'See everything', to: link }, ...(hasTaste(c.taste) ? [] : [{ label: 'Take the taste quiz', to: '/taste' }])] };
}

function similar(p: Product, c: GuideContext): GuideReply {
  const near = recommend(products.filter((x) => x.id !== p.id && x.stock > 0 && (x.design.templateId === p.design.templateId || x.category === p.category)), c.taste)
    .sort((a, b) => Number(b.product.design.templateId === p.design.templateId) - Number(a.product.design.templateId === p.design.templateId)).slice(0, 3);
  return { text: `Closest to ${p.name} in our catalog:`, products: near.map(({ product, reason }) => ({ product, reason })), actions: [{ label: `Change ${p.name} instead`, to: `/create?from=${p.id}` }] };
}

function create(c: GuideContext): GuideReply {
  return {
    text: c.studio ? 'You’re in the studio now. I can point to each part of it.' : 'There are three ways to start in Create:',
    steps: c.studio ? undefined : ['Describe your idea and get a simulated sketch to edit.', 'Start from a blank template, such as a dress or a ring.', 'Change something a maker already sells.'],
    actions: [{ label: 'Walk me through it', tour: 'create' }, ...(c.product ? [{ label: `Change ${c.product.name}`, to: `/create?from=${c.product.id}` }] : c.studio ? [] : [{ label: 'Open Create', to: '/create' }])],
  };
}

function fitting(c: GuideContext): GuideReply {
  const t = c.product?.design.templateId ?? c.studio;
  if (t && !templateById[t].tryOn) return { text: `The fitting room is only for clothing, so it can’t show ${c.product?.name ?? 'this design'}.${c.product && c.product.sizes.length === 1 ? '' : ' Its sizes are listed on the product page.'}${c.product ? ' See in Scale compares its catalog measurements with everyday objects.' : ''}`, actions: [{ label: 'Clothes I can try on', to: '/discover?tryon=1' }] };
  const best = c.product ? ` On your current mannequin, ${closestSize(c.product.design, bodyOf(c.mannequin))} is the closest size on the demo chart.` : '';
  return {
    text: `The fitting room draws clothes on an adjustable mannequin. It’s approximate, and no photo is needed.${best}`,
    steps: ['Open a piece of clothing and press Try it on.', 'Choose a size and read the fit notes.', 'Compare sizes, or your version with the original.'],
    actions: [{ label: 'Walk me through it', tour: 'fitting' }, ...(c.product ? [] : [{ label: 'Clothes I can try on', to: '/discover?tryon=1' }])],
  };
}

function checkout(text: string, c: GuideContext): GuideReply {
  const held = c.lines.filter((l) => l.hold);
  if (has(text, /declin|fail|didn.?t (go|work)|error/)) return { text: `Payments here are pretend, and the option you pick decides the result. “${paymentMethods.find((m) => !m.error)!.name}” succeeds. Your basket is kept when a payment fails.`, actions: [{ label: 'Go to checkout', to: c.lines.length ? '/checkout' : '/basket' }] };
  if (!c.lines.length) return { text: 'Your basket is empty, so there’s nothing to check out yet. Payment here is a demo: no card details and no charge.', actions: [{ label: 'Find something', to: '/discover' }] };
  if (held.length) return { text: `Checkout is waiting on ${held.length === 1 ? 'one item' : `${held.length} items`}. ${held.map((l) => `${l.name}: ${HOLD_TEXT[l.hold!]}`).join(' ')}`, actions: [{ label: 'Open basket', to: '/basket' }] };
  return { text: `You’re ready. With standard delivery it comes to ${money(totals(c.lines, 'standard').total)}. It’s a demo, so no money moves and nothing ships.`, actions: [{ label: 'Walk me through it', tour: 'checkout' }, ...(c.path === '/checkout' ? [] : [{ label: 'Go to checkout', to: '/checkout' }])] };
}

export const HANDOFF: GuideReply = { text: 'I can show you how a handover to a person would work. It’s simulated: nobody is on the other end and nothing is sent.', actions: [{ label: 'Try demo support', support: true }] };

const BUYING = /\b(recommend|suggest|show me|find|looking for|gift|present|buy|shop for|under \$?\d|i (want|need)|something)\b/;
const ASKING = /^(how|where|why|what('s| is| are| does)|can (i|you)|do |does |is |are |will |when )/;

export function answer(input: string, c: GuideContext): GuideReply {
  const t = input.toLowerCase().replace(/[’]/g, '\'').trim();
  if (has(t, /\b(human|real person|a person|someone|agent|representative|customer (service|support)|support|complain(t)?|speak to|talk to)\b/)) return HANDOFF;
  if (has(t, /^(hi|hey|hello|good (morning|afternoon|evening))\b[\s!.]*$/)) return { text: 'Hello. Ask me to find something, explain a feature or take you somewhere.' };
  if (has(t, /^(thanks|thank you|cheers|ok|okay|great)\b[\s!.]*$/)) return { text: 'You’re welcome. I’ll be here.' };
  if (has(t, /\b(maker|assistant|estimate|how much (does|will|would) (it|custom)|cost(s)?|cheaper version|material(s)?)\b/) && !has(t, BUYING)) return { text: 'That’s the Maker & Cost Assistant’s job. In the studio, open “Maker & cost” for an itemized estimate, material notes, alternatives and demo maker reviews.', actions: [{ label: 'Walk me through Create', tour: 'create' }, ...(c.product ? [{ label: `Price changes to ${c.product.name}`, to: `/create?from=${c.product.id}` }] : [])] };
  if (has(t, /\b(theme|background|appearance|dark mode)\b|colou?rs? of (the |this )?(app|site|page|turaka)|(app|site|page|turaka)('s)? colou?rs?/)) return { text: 'You can give Turaka a solid colour or your own gradient, set its direction, and preview it before saving.', actions: [{ label: 'Change the look', to: '/profile#appearance' }] };
  if (has(t, /\b(similar|like this|alternatives?)\b/) && c.product) return similar(c.product, c);
  if (has(t, /\b(phone|iphone|pixel|galaxy|compatib\w*)\b/) && !has(t, /\b(recommend|show me|find|buy)\b/)) return { text: 'Use “Will it fit?” on a phone case page. I only call a case a fit when its maker lists your exact phone. If it isn’t listed, the answer is “unconfirmed”.', actions: [{ label: 'See phone cases', to: '/discover?q=phone%20case' }] };
  if (has(t, /\b(try (it |this |them |clothes )?on|fitting|mannequin|virtual|(what|which|my|right) size|size (should|chart|guide)|will it fit|measurements?)\b/)) return fitting(c);
  if (has(t, /\b(how big|scale|dimensions?|tall|wide)\b/) && ASKING.test(t)) return { text: 'See in Scale, on the pages of products you can’t try on, compares catalog measurements with everyday objects. If the catalog doesn’t give a size, we don’t guess one.', actions: c.product && !templateById[c.product.design.templateId].tryOn ? [] : [{ label: 'See home pieces', to: '/discover?category=home' }] };
  if (has(t, /\b(create|design|customi[sz]\w*|personali[sz]\w*|invent|sketch|studio|3d|make (it |this |one |my |an? )|change (it|this))\b/)) return create(c);
  if (has(t, /\b(where.*order|track|my orders?|past orders?|refund|return(s|ing)?|cancel)\b/)) { const o = c.orders[0]; return { text: `Orders here are fictional, so there’s nothing to deliver, return or refund.${o ? ` Your latest demo order is ${o.ref}.` : ''}`, actions: [o ? { label: 'Open latest order', to: `/order/${o.ref}` } : { label: 'See demo orders', to: '/profile' }] }; }
  if (has(t, /\b(check ?out|pay(ing|ment)?|card|declined?|deliver\w*|shipping|address)\b/)) return checkout(t, c);
  if (has(t, /\bbasket|\bcart\b/)) return { text: c.lines.length ? `You have ${c.lines.length === 1 ? 'one kind of item' : `${c.lines.length} kinds of item`} in your basket.` : 'Your basket is empty.', actions: [c.lines.length ? { label: 'Open basket', to: '/basket' } : { label: 'Find something', to: '/discover' }] };
  if (has(t, /\b(saved|wishlist|favou?rites?)\b/)) return { text: 'Tap the heart on any product to save it. Saved items stay on this device.', actions: [{ label: 'See saved', to: '/discover?saved=1' }] };
  if (has(t, /\b(quiz|my taste|preferences?)\b/)) return { text: 'Six picture questions decide what we show you first. You can skip or change any of them.', actions: [{ label: 'Open the quiz', to: '/taste' }] };
  if (has(t, /\b(motion|animations?|moving)\b/)) return { text: 'Use the button at the top right, or the Motion setting in your profile, to reduce movement.', actions: [{ label: 'Motion setting', to: '/profile#motion' }] };
  if (has(t, /\b(privacy|private|my data|stored?|delete|reset|account|sign (in|up)|log ?in)\b/)) return { text: 'There are no real accounts. Your choices are kept only in this browser, and you can clear them from your profile.', actions: [{ label: 'Open profile', to: '/profile#reset' }] };
  if (has(t, /\b(install|offline|download|home screen)\b/)) return { text: 'Once Turaka has loaded, it also opens offline. Many browsers can install it from their menu or share sheet. If yours offers a button, it’s in your profile.', actions: [{ label: 'Open profile', to: '/profile' }] };
  if (has(t, /\b(what is|what's|about|is) (this|turaka)\b|\breal\b/)) return { text: 'Turaka is a marketplace prototype. Buy something ready-made, change it, or invent it. The products, makers, prices and payments are fictional.', actions: [{ label: 'How Create works', ask: 'How does Create work?' }, { label: 'Look around', to: '/discover' }] };
  if (has(t, BUYING) || maxPrice(t) !== null || catalogWords(t).length) return pick(t, c);
  return { text: 'I didn’t understand that one. I answer from a set list of topics, so try one of these.', actions: [{ label: 'Recommend something', ask: 'Recommend something for me' }, { label: 'How Create works', ask: 'How does Create work?' }, { label: 'Help with checkout', ask: 'Help me check out' }, { label: 'Talk to a person', ask: 'Talk to a person' }] };
}

/** Questions worth asking on the page the shopper is looking at. */
export function suggestions(c: GuideContext): string[] {
  const out: string[] = [];
  if (c.product) {
    if (templateById[c.product.design.templateId].tryOn) out.push('Which size should I try?');
    else out.push(c.product.compatibility ? 'Will it fit my phone?' : 'How big is it?');
    out.push('Show me something similar', 'Can I change this?');
  } else if (c.studio) { out.push('How does the studio work?', 'What will it cost?'); if (templateById[c.studio].tryOn) out.push('How do I try it on?'); }
  else if (c.path === '/basket' || c.path === '/checkout') out.push('Help me check out', 'Is this a real payment?');
  else if (c.path === '/create') out.push('How does Create work?', 'What will it cost?');
  else if (c.path === '/profile') out.push('Change the app’s colours', 'Where is my data stored?');
  else out.push('Recommend something for me', 'Something for a party under $100', 'How does Create work?');
  return [...out, 'Talk to a person'];
}
