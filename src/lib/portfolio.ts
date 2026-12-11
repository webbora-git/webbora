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
    name: "IBMS", kind: "Integrated business management system", url: null, img: products.systems,
    lead: "An integrated business management system that keeps stock, sales, staff, customers and payments in one place, with M-Pesa built in.",
    detail: "Most small and mid-sized businesses run on a notebook for sales, a spreadsheet for stock, WhatsApp for orders and Excel for accounts, and none of them agree with each other. IBMS brings those into one system. Staff record sales and stock movements as they happen, customers and suppliers have their own records, payments come in through M-Pesa and are matched to the right invoice, and the owner sees how the business is doing from one dashboard without calling three different people. Every person signs in with their own role, so a cashier sees the till and a manager sees the reports, and every change is logged.",
    tags: ["Stock control", "Sales & invoices", "Roles & reports"],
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
  {
    name: "Webbora", kind: "Client management dashboard", url: null, docsUrl: "/docs", img: products.webapps,
    lead: "The dashboard we run Webbora on: clients, renewals, billing, contracts, maintenance and messages in one private place.",
    detail: "We built our own client management system because we needed it ourselves. It keeps every client with their domains, hosting and plans, reminds us before anything expires, issues invoices in Kenya shillings, drafts and signs contracts online, tracks maintenance, and gives clients a login where they see their own records and message the team. Staff get roles and permissions, an audit log records every sensitive change, and the whole thing installs on a phone like an app.",
    tags: ["Clients & renewals", "Billing & contracts", "Roles & messages"],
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
