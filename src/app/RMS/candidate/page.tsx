'use client'; // only if you're using app router

import { HvIcon } from "@/features/hv/HvIcon";

// Public thank-you page in the prototype's candidate-facing style (new screens/ai-interview.html, final step).
export default function ThankYouPage() {
    return (
        <div className="hv" data-page="ai-interview">
            <main>
                <section className="card done">
                    <div className="big"><HvIcon name="check" /></div>
                    <h1 data-ui="title" style={{ fontSize: 24, letterSpacing: "-.5px" }}>
                        Thank You for Applying!
                    </h1>
                    <p style={{ fontSize: 13, color: "#475467", lineHeight: 1.7, marginTop: 8 }}>
                        {`Thank you for applying. We’ve received your application and will get back to you soon.`}
                    </p>
                </section>
            </main>
        </div>
    );
}
