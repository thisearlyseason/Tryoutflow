import type { Metadata } from 'next';

import { marketingMetadata } from '../../../modules/marketing/content/metadata';

export const metadata: Metadata = marketingMetadata({
  path: '/terms',
  title: 'Terms of Service | TryoutFlow',
  description:
    'Read the terms for TryoutFlow accounts, tryout registration, subscriptions, athlete data and support.',
});

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-sm font-black uppercase tracking-[0.18em] text-[var(--color-primary)]">
        Terms of service · Effective December 17, 2026
      </p>
      <h1 className="mt-4 text-[clamp(2.75rem,7vw,5.5rem)] font-black leading-[0.94] tracking-[-0.055em]">
        Terms for using TryoutFlow
      </h1>
      <p className="mt-6 max-w-3xl text-lg leading-8 text-[var(--color-text-muted)]">
        GameDay Technologies operates TryoutFlow. These terms describe what we provide, what
        organizations and families are responsible for, and how to cancel or get help. If you act
        for an organization, you must have authority to agree for it.
      </p>

      <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2 [&_h2]:text-2xl [&_h2]:font-black [&_p]:mt-3 [&_p]:leading-7 [&_p]:text-[var(--color-text-muted)] [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:text-[var(--color-text-muted)]">
        <section>
          <h2>Organizations and authorized users</h2>
          <p>
            Account holders must be aged 18 or older. A subscribing organization must be legally
            able to enter the agreement and appoint an owner. The organization is responsible for
            its staff accounts, role assignments, evaluator scopes, registration instructions,
            lawful authority over submitted information, and activity performed by its authorized
            users. Credentials may not be shared.
          </p>
        </section>
        <section>
          <h2>Guardians and public registration</h2>
          <p>
            Only a parent, guardian or other authorized adult may register a minor. Provide accurate
            details, review the event rules and share only information needed for the tryout. If
            details change, contact the organizer. Registration does not guarantee an evaluation, a
            place on a team or permission to participate.
          </p>
        </section>
        <section>
          <h2>The service</h2>
          <p>
            We provide tools for registration, check-in, scoring, rankings, roster planning,
            reporting and communication. Access depends on your role, organization and plan. Use the
            service only for authorized sports activities. We may change features or interrupt
            access for maintenance. We will communicate material changes that affect paid access. A
            specific uptime or support commitment applies only if we agree to it in writing.
          </p>
        </section>
        <section>
          <h2>Human roster decisions</h2>
          <p>
            Scores, aggregates, filters, comparisons, and completion indicators are decision-support
            tools. TryoutFlow does not make athlete selections. The organization and its directors
            remain solely responsible for evaluation methods, fairness, accommodations, eligibility,
            roster decisions, and communications.
          </p>
        </section>
        <section>
          <h2>Acceptable use</h2>
          <ul>
            <li>Do not access another organization’s data or bypass roles and assignments.</li>
            <li>Do not upload unlawful, excessive, harmful, or unrelated sensitive information.</li>
            <li>Do not interfere with security, availability, rate limits, or other users.</li>
            <li>
              Do not use the service to discriminate unlawfully, harass, surveil, or make solely
              automated decisions about athletes.
            </li>
          </ul>
        </section>
        <section>
          <h2>Subscription and payment</h2>
          <p>
            The optional seven-day Pro trial requires no card and ends without a charge. To continue
            paid features, choose a paid plan. Single Tryout Pro is a one-time purchase for the
            selected tryout. Monthly and annual subscriptions renew at the end of each billing
            period until cancelled. Review the amount, currency, taxes and billing interval shown at
            checkout before confirming. Web prices are in USD unless stated otherwise. We will
            notify you before a price increase takes effect and obtain consent when required.
          </p>
          <p>
            For a web subscription, use the billing portal to cancel before renewal. Cancellation
            takes effect when the paid period ends. If you cannot open the portal, contact us
            promptly. For purchases through an app store, use that store to manage renewals,
            cancellation, refunds and restoration. Deleting an account or uninstalling an app does
            not by itself cancel a subscription.
          </p>
          <p>
            We review web refund requests individually. Email the purchase date, plan and
            organization name without card details. This process does not limit any refund or
            cancellation right provided by law. A failed or reversed payment may limit paid
            features. Access depends on verified payment status. Contact support if a confirmed
            purchase is missing.
          </p>
        </section>
        <section>
          <h2>Organization data and permitted use</h2>
          <p>
            You retain your rights to the information you submit. You authorize us and our service
            providers to process it only to operate, secure and support TryoutFlow, follow
            authorized instructions and meet legal obligations. We retain our rights to the
            software. You may use it within your plan and permissions. You do not need to give us
            feedback or transfer ownership of your records.
          </p>
        </section>
        <section>
          <h2>Privacy and minor-athlete information</h2>
          <p>
            Read our{' '}
            <a className="underline" href="/privacy">
              Privacy Notice
            </a>{' '}
            before submitting information. Organizations must obtain required permissions, explain
            why they collect athlete information and restrict staff access. Direct questions about
            evaluations and selection to the organizer. Contact us for help with access, correction
            or deletion. Do not include sensitive athlete details in an initial email.
          </p>
          <p>
            Use{' '}
            <a className="underline" href="/delete-account">
              account deletion
            </a>{' '}
            or contact support to start a request. We complete verified account-deletion requests
            within seven days and confirm by email. Organization-controlled records, legally
            required evidence and backup copies follow the separate provisions in our Privacy
            Notice.
          </p>
        </section>
        <section>
          <h2>Communications and exports</h2>
          <p>
            Check recipients, message content and export permissions before confirming. Submission
            does not guarantee delivery. A roster decision, a message and an export are separate
            actions. Use only approved destinations and protect downloaded copies. Demo integrations
            do not transfer records to a live provider.
          </p>
        </section>
        <section>
          <h2>Suspension and termination</h2>
          <p>
            We may restrict access to address security risks, unlawful use, nonpayment or a material
            breach. We will explain the reason and allow a reasonable opportunity to correct it when
            safe and legally permitted. You can ask us to review a restriction. You may stop using
            TryoutFlow at any time. Cancel subscriptions separately and export authorized records
            before access ends. Contact us if you need assistance with an export.
          </p>
          <p>
            Ending a subscription does not erase organization records. Obligations covering accrued
            charges, protection of confidential information, data rights and disputes about past use
            continue as applicable.
          </p>
        </section>
        <section>
          <h2>Disclaimers and liability</h2>
          <p>
            The organizer is responsible for supervision, safety and decisions at the event.
            TryoutFlow does not provide medical advice or clear athletes to play. We cannot
            guarantee uninterrupted service, message delivery or any particular selection outcome.
            Each party remains responsible for its actions under applicable law. Nothing in these
            terms excludes mandatory warranties, limits non-waivable rights or imposes a contractual
            liability cap or indemnity.
          </p>
        </section>
        <section>
          <h2>Law, disputes, and contact</h2>
          <p>
            These terms and any applicable signed service agreement govern your use. If they
            conflict, the signed agreement controls to the extent permitted by law. If a provision
            is unenforceable, the remaining provisions continue to apply. We will give notice of
            material changes before they take effect and request agreement where required.
          </p>
          <p>
            Contact us to discuss a concern. You may also use any regulator, tribunal or court with
            jurisdiction under applicable law. No exclusive venue or mandatory arbitration is
            required. These terms do not waive consumer protections.
          </p>
          <p>
            Support: GameDay Technologies,{' '}
            <a className="underline" href="mailto:gamedaysportstech@gmail.com">
              gamedaysportstech@gmail.com
            </a>
            . Send contractual notices to this address unless a signed agreement or applicable law
            requires another method.
          </p>
        </section>
      </div>
    </article>
  );
}
