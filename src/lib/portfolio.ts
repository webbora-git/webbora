// Case studies shown on the /portfolio page. Featured = real client work with live links.
// "More work" entries are stand-ins until the owner supplies the real projects (url: null = link not live yet).
import { featuredWork, moreWork, products } from "@/lib/site-images";
import type { SiteImage } from "@/lib/site-images";

export type CaseStudy = {
  name: string;
  kind: string;
  lead: string;
  detail: string;
  url: string | null;
  /** Optional documentation page for the project; shown as a Documentation button. */
  docsUrl?: string;
  tags: string[];
  img: SiteImage;
};

export const featured: CaseStudy[] = [
  {
    name: "Hodii", kind: "Real estate website", url: "https://hodii.co.ke", docsUrl: "https://www.hodii.co.ke/docs", img: featuredWork.hodii,
    lead: "A real estate website for Kenya where people find houses to rent or buy, listed by verified agents with no fake listings.",
    detail: "House hunting is one of the hardest parts of moving somewhere new, and almost everyone has been through it at least once. With Hodii we set out to solve not only the problems the client described to us, but also the ones we have faced ourselves while looking for a new place to call home. The platform brings together solutions to the biggest issues with online house hunting: fake listings, trust, scams, user experience and dated design. It covers everything needed for property discovery, including natural language search, property filters, circle-to-search maps, centre-point and distance filtering, agency and agent roles, management dashboards, lead tracking, embedded payments and analytics dashboards, along with many other modern features that make the experience far more efficient.",
    tags: ["House listings", "Map search", "Verified agents"],
  },
  {
    name: "IBMS", kind: "Integrated business management system", url: null, docsUrl: "/docs", img: products.systems,
    lead: "One system for the whole customer side of a business: clients, renewals, invoices and payments, contracts signed online, maintenance and team messaging.",
    detail: "Agencies, service firms and growing companies usually run on contacts in a phone, deadlines in someone's head, invoices in Excel and decisions in WhatsApp groups. IBMS brings those into one private system. Every customer has one record with their people, projects, renewals and files. Reminders come before anything expires. Invoices and payments are kept in Kenya shillings, contracts are split into phases and signed online, and customers have their own login where they see their invoices, contracts and shared files and message the right desk. The team has a notice board and private messages, roles decide who sees what, every sensitive action is written to an audit log, and it installs on a phone like an app. The full guide is in the documentation.",
    tags: ["Clients & renewals", "Billing & contracts", "Client portal & messages"],
  },
  {
    name: "Midnight News", kind: "News platform", url: "https://www.themidnightnews.com", img: featuredWork.midnight,
    lead: "Midnight News is a global news publication platform for readers who want the news without the clutter.",
    detail: "It covers world affairs, tech, climate and sport across thirteen sections, with a live headline ticker, picks from the editors and the Midnight Report, a short daily roundup. Our aim was a user experience that is intuitive, with a beautiful and modern interface, and that lets readers get what they need without the clutter that usually comes with news platforms.",
    tags: ["Newsroom", "Live ticker", "Daily brief"],
  },
  {
    name: "Elite Wood Furniture", kind: "Online showroom & dashboard", url: "https://elitewoodfurniture.co.ke", img: featuredWork.eliteWood,
    lead: "An online showroom for Elite Wood Furniture, a solid wood furniture showroom on Thika Road in Ruiru, with an inventory and analytics dashboard behind it.",
    detail: "Walk into the Elite Wood showroom and you see dining sets in mahogany and mvule, deep velvet sofas, carved coffee tables and full bedroom sets, all made by hand. They wanted customers to get that same feeling from their phones. We built an online showroom where people browse every piece by room, see the wood, fabric and sizes up close, ask a question or reserve a piece, and pay online. Behind it sits an inventory and analytics dashboard, so the team always knows what is on the floor, what is in the workshop and what is selling.",
    tags: ["E-commerce", "Inventory management", "Analytics dashboard"],
  },
];

export const more: CaseStudy[] = [
  { name: "Mwangi Transporters", kind: "Trucking", url: null, img: moreWork.trucking, lead: "A booking and tracking system for a long-haul trucking company.", detail: "Mwangi Transporters wanted their clients to book loads and follow their cargo without having to call the office. We built a platform where clients book online and follow the truck on a map, with the invoice ready when the cargo arrives.", tags: ["Bookings", "Fleet tracking", "Invoices"] },
  { name: "Kilimani Dry Cleaners", kind: "Dry cleaning", url: null, img: moreWork.laundry, lead: "A pickup and delivery booking site for a dry cleaner in Kilimani.", detail: "Kilimani Dry Cleaners looks after suits, shirts, dresses and linen for busy people around Kilimani and Lavington. We built a booking site where customers pick a collection time, pay by M-Pesa and get an SMS when their clothes are pressed, covered and on the way back to their door.", tags: ["Pickups", "M-Pesa", "SMS updates"] },
  { name: "Eastlands Movers", kind: "Moving company", url: null, img: moreWork.moving, lead: "A quoting and scheduling platform for a home and office moving company.", detail: "Eastlands Movers wanted to stop giving every quote over the phone. We built a platform where customers get a price in a few minutes and pick a moving date, and the crew sees each job on their phones.", tags: ["Quotes", "Calendar", "Crew app"] },
  { name: "Tropika Juice Co.", kind: "Juice company", url: null, img: moreWork.juice, lead: "An online ordering platform for a fresh juice brand.", detail: "Tropika Juice Co. sells to both shops and households. We built an online shop with wholesale ordering, so shops can reorder their usual stock in a couple of taps, and weekly delivery subscriptions for households.", tags: ["Online shop", "Wholesale", "Subscriptions"] },
  { name: "Tumaini Foundation", kind: "Charity", url: null, img: moreWork.charity, lead: "A donation website for a charity that supports schools and families.", detail: "Tumaini Foundation wanted donors to see the difference their money makes. We built a website that tells the story of each programme, takes donations by M-Pesa or card, and shows where the money goes.", tags: ["Donations", "Stories", "Volunteers"] },
  { name: "Smash Burger House", kind: "Burger restaurant", url: null, img: moreWork.burger, lead: "An online ordering system for a burger restaurant.", detail: "Smash Burger House kept missing orders during the lunch rush. We built an ordering platform where customers order from the menu online, the order goes straight to the kitchen, and customers can follow the delivery to their door.", tags: ["Menu", "Online orders", "Delivery"] },
  { name: "Limuru Greens", kind: "Vegetable boxes", url: null, img: moreWork.vegetables, lead: "A weekly vegetable box platform for a farm in Limuru.", detail: "Limuru Greens delivers farm-fresh vegetable boxes to people's doors. We built a platform where customers choose their box and delivery day and pay online, and the farm sees exactly what to pack the night before.", tags: ["Veg boxes", "Delivery days", "M-Pesa"] },
];

/** Domain shown on a case study's live link, e.g. "hodii.co.ke". */
export const displayDomain = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
