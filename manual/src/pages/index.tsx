import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import styles from './index.module.css';

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        <Heading as="h1" className="hero__title">
          {siteConfig.title}
        </Heading>
        <p className="hero__subtitle">{siteConfig.tagline}</p>
        <div className={styles.buttons}>
          <Link
            className="button button--secondary button--lg"
            to="/docs/tutorials/getting-started">
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title={`${siteConfig.title} manual`}
      description="Documentation for repository-tailored GitHub Copilot Agents, Skills, and Instructions">
      <HomepageHeader />
      <main>
        <section className="container margin-vert--lg">
          <Heading as="h2">Explore the manual</Heading>
          <ul>
            <li>
              <Link to="/docs/explanation/how-spindle-works">How Spindle works</Link>
            </li>
            <li>
              <Link to="/docs/guides/blueprints">Install and update Blueprints</Link>
            </li>
            <li>
              <Link to="/docs/guides/settings">Configure project settings</Link>
            </li>
            <li>
              <Link to="/docs/guides/sdd-workspaces">Use SDD workspaces</Link>
            </li>
            <li>
              <Link to="/docs/reference/cli">Browse the CLI reference</Link>
            </li>
          </ul>
        </section>
      </main>
    </Layout>
  );
}
