import { FaFacebookF, FaInstagram, FaTwitter } from "react-icons/fa";
import { FaAppleWhole } from "react-icons/fa6";

export default function Footer() {
    return (
        <footer className="mt-20 border-t border-white/50 bg-stone-950 text-white">
            <div className="page-shell grid gap-10 py-14 md:grid-cols-3">
                <div className="space-y-4">
                    <div className="flex items-center gap-3 text-2xl font-bold">
                        <span className="rounded-2xl bg-orange-500 p-3 text-white"><FaAppleWhole /></span>
                        <span className="font-serif">MangoMart</span>
                    </div>
                    <p className="max-w-sm text-sm leading-7 text-stone-300">
                        A role-based mango marketplace for verified orchard sellers, quality-controlled by admins, and built for direct buyer trust.
                    </p>
                </div>
                <div className="space-y-3 text-sm text-stone-300">
                    <h3 className="text-lg font-semibold text-white">Platform Desk</h3>
                    <p>Rajshahi Trade Hub, Mango Avenue 21</p>
                    <p>support@mangomart.local</p>
                    <p>+880 1700 112233</p>
                    <p>Daily operations: 8:00 AM - 10:00 PM</p>
                </div>
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Follow the harvest</h3>
                    <div className="flex gap-4 text-2xl">
                        <a href="#" className="rounded-full bg-white/10 p-3 transition hover:bg-orange-500"><FaFacebookF /></a>
                        <a href="#" className="rounded-full bg-white/10 p-3 transition hover:bg-orange-500"><FaInstagram /></a>
                        <a href="#" className="rounded-full bg-white/10 p-3 transition hover:bg-orange-500"><FaTwitter /></a>
                    </div>
                    <p className="text-sm text-stone-400">Seller performance ranking, seasonal alerts, and invoice-ready order summaries are surfaced from the dashboard.</p>
                </div>
            </div>
            <div className="border-t border-white/10 py-4 text-center text-sm text-stone-400">
                MangoMart platform for role-based commerce workflows.
            </div>
        </footer>
    );
}
