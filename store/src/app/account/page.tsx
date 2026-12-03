import styles from "./account.module.css";
import Link from "next/link";

export default function AccountPage(){
    
    return(
        <main className={styles.AccountPage}>
            <Link href="/" className={styles.backLink}>← Back to Main Page</Link>
            
            <h1 className={styles.pageTitle}>Account Setting</h1>
            <p className={styles.pageDescription}>Manage your profile and account security.</p>

            <section className={styles.settingsSection} aria-labelledby="profile-heading">

            </section>
        </main>
    );
}