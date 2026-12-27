/**
 * @fileoverview Plain-English guide explaining Customer Management and what
 * customers experience on the public catering website.
 */
import { ArrowRight, Globe, Image as ImageIcon, Store, Users } from "lucide-react";
import GuideSectionCard from "./GuideSectionCard";

/** Props for {@link CustomersAndSiteGuide}. */
interface CustomersAndSiteGuideProps {
  /** Opens the Customers page directly from this section. */
  onOpenCustomers: () => void;
}

/** Explains saved customers, automatic email linking, and public customer pages. */
export default function CustomersAndSiteGuide({
  onOpenCustomers,
}: CustomersAndSiteGuideProps) {
  return (
    <>
      <GuideSectionCard
        id="guide-customers"
        icon={<Users className="w-5 h-5" />}
        iconBgClass="bg-blue-100 text-blue-700"
        title="Customers & Automatic Account Linking"
        subtitle="Keep repeat customer info, multiple addresses, and past orders together."
      >
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900 text-xs">
              Multiple Labeled Addresses
            </h4>
            <p className="text-xs text-slate-600">
              Each customer can have several saved addresses (like{" "}
              <em>Home</em>, <em>Office</em>, or <em>Temple Hall</em>). Click{" "}
              <strong>Maps</strong> next to any address to open it in Google
              Maps.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900 text-xs">
              Automatic Account Linking
            </h4>
            <p className="text-xs text-slate-600">
              If you add a customer manually with their email and they later
              create an online account with that same email, the website links
              them automatically and shows a green{" "}
              <strong>Linked Account</strong> badge.
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600">
          Click the <strong>Orders</strong> pill next to any customer&apos;s
          name to expand and view all of their linked orders right inside the
          Customers page. Any new venue addresses a customer saves during online
          checkout also appear in the delivery dropdown when you create an order
          for them.
        </p>

        <button
          type="button"
          onClick={onOpenCustomers}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          Open Customers
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </GuideSectionCard>

      <GuideSectionCard
        id="guide-branding-photos"
        icon={<ImageIcon className="w-5 h-5" />}
        iconBgClass="bg-amber-100 text-amber-700"
        title="Branding, Logo & Storefront Photos"
        subtitle="Customize your business name, logo, dish photo library, real kitchen gallery, and public banners."
      >
        <div className="grid gap-3 md:grid-cols-2 text-xs text-slate-600">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-teal-600" />
              Business Name &amp; Custom Logo (Contact Info)
            </h4>
            <p>
              Open <strong>Contact Info</strong> (<code>/admin/contact</code>) to
              change your <strong>Business Name</strong> and{" "}
              <strong>upload or remove a custom Logo</strong> (JPG, PNG, or
              WebP). Updates appear instantly in the header, footer, admin bar,
              and printed PDF receipts.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900">
              Menu Photo Library (Photos → Menu Photo Library)
            </h4>
            <p>
              Upload photos, paste copied images, or search Wikimedia Commons to
              save reusable dish pictures directly inside Firebase, organized by
              menu category.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900">
              Real Photos Gallery (Photos → Real Photos)
            </h4>
            <p>
              Upload authentic pictures from real catering events with a caption
              and optional dish name. They appear on the Home preview and the
              dedicated <strong>Gallery</strong> page (<code>/gallery</code>).
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900">
              Showcase Photos (Photos → Showcase Photos)
            </h4>
            <p>
              Upload, replace, or reset all 8 public banners —{" "}
              <strong>Home Hero</strong>, <strong>Featured Dish 1–3</strong>{" "}
              (with editable titles &amp; descriptions),{" "}
              <strong>About Hero</strong>, <strong>About Story</strong>,{" "}
              <strong>Menu Banner</strong>, and <strong>Login Welcome</strong>.
              Any empty slot shows a clean built-in placeholder automatically.
            </p>
          </div>
        </div>
      </GuideSectionCard>

      <GuideSectionCard
        id="guide-public-site"
        icon={<Globe className="w-5 h-5" />}
        iconBgClass="bg-slate-200 text-slate-800"
        title="What Customers See on Your Website"
        subtitle="A quick overview of the public storefront pages your customers use."
      >
        <ul className="grid gap-3 sm:grid-cols-2 text-xs text-slate-600">
          <li className="rounded-xl border border-slate-200 p-3.5 space-y-1">
            <p className="font-semibold text-slate-900">
              Home, About &amp; Policies
            </p>
            <p>
              Introduces Local Catering, showcases your{" "}
              <strong>Real Kitchen Photos</strong> gallery (once uploaded),
              explains pick-up/delivery and bulk pricing, and shares a dedicated{" "}
              <strong>Order &amp; Cancellation Policies</strong> page.
            </p>
          </li>
          <li className="rounded-xl border border-slate-200 p-3.5 space-y-1">
            <p className="font-semibold text-slate-900">Live Menu &amp; Cart</p>
            <p>
              Shows visible dishes with <strong>search</strong>,{" "}
              <strong>dietary/Popular/Combo filter pills</strong>, dish photos,
              lead-time notices, and automatic bulk tiers. Cart items stay saved
              even after a page refresh.
            </p>
          </li>
          <li className="rounded-xl border border-slate-200 p-3.5 space-y-1">
            <p className="font-semibold text-slate-900">Checkout</p>
            <p>
              Signed-in customers pick a saved name/venue or add a new one, see
              unavailable/blackout dates blocked automatically (plus short-notice
              lead-time warnings), and send the order request as{" "}
              <em>Pending Confirmation</em>.
            </p>
          </li>
          <li className="rounded-xl border border-slate-200 p-3.5 space-y-1">
            <p className="font-semibold text-slate-900">
              My Orders &amp; My Profile
            </p>
            <p>
              <strong>My Orders</strong> tracks live status updates, includes{" "}
              <strong>Reorder</strong> (re-adds past dishes to cart in one
              click) and <strong>Receipt / PDF</strong>, and supports order-number
              search. <strong>My Profile</strong> manages saved names, phones,
              and delivery addresses anytime.
            </p>
          </li>
        </ul>

        <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
          <strong>Admin Shortcut:</strong> To switch back to the customer view,
          click <strong>Public Site</strong> in the top right bar. To return
          here anytime, visit <code>/admin</code> or click{" "}
          <strong>Admin Login</strong> at the bottom of the customer Login box.
        </p>
      </GuideSectionCard>
    </>
  );
}
