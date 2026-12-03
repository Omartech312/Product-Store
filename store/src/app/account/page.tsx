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

    return(
        <>
        <section className={styles.settingsSection} aria-labelledby="profile-heading">
            <h2 id="profile-heading">Profile</h2>

            <dl className={styles.profileDetails}>
                <div className={styles.profileRow}>
                    <dt>Name</dt>
                    <dd>{session.user.name}</dd>
                </div>

                <div className={styles.profileRow}>
                    <dt>Email</dt>
                    <dd>{session.user.email}</dd>
                </div>
            </dl>
        </section>

        <section className={styles.settingsSection} aria-labelledby="security-heading">
            <h2 id="security-heading">Security</h2>
            <p>Manage your password here.</p>
        </section>
    </>
    )
}