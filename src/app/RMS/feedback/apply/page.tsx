'use client';
import { useRouter } from "next/navigation";
import { HvIcon } from "@/features/hv/HvIcon";

// Shown after an interviewer submits feedback from a shared link. Prototype language: one compact confirmation card.
export default function FeedbackThankYouPage() {
    const router = useRouter()
    return (
        <div className="hv" data-page="feedback">
            <section className="card" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                <span className="sq ic-green"><HvIcon name="check" /></span>
                <h1 style={{ fontSize: 20, fontWeight: 700, flex: 1 }}>Feedback Submitted!</h1>
                <button type="button" className="btn" onClick={() => router.push("/")}>Go Login</button>
            </section>
        </div>
    );
}
