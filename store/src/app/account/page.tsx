"use client";

import styles from "./account.module.css";
import Link from "next/link";
import {authClient} from "../lib/auth-client";

export default function AccountPage() {
    return (
        <main className={styles.accountPage}>
            <Link href="/" className={styles.backLink}>
                ← Back to products
            </Link>

            <h1 className={styles.pageTitle}>Account settings</h1>
            <p className={styles.pageDescription}>
                Manage your profile and account security.
            </p>

            <AccountContent />
        </main>
    );
}

function AccountContent(){
    const { data: session, isPending, error } = authClient.useSession();

    if(isPending){
        return <p role="status">Loading your account...</p>
    }

    if(error){
        return(
            <p role="alert">Couldnt load your account. Please refresh and retry.</p>
        )
    }

    if(!session){
        return(
            <section className={styles.settingsSection}>
                <h2>Log in to view your account</h2>
                <Link href="/sign-up" className={styles.accountLink}>Sign up / Log in</Link>
            </section>
        )
    }
}