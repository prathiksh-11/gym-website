import dayjs from 'dayjs';
import type { Branch, Trainer } from '@/types';
import { amountInWords } from '@/utils/amount-in-words';
import {
  computeOfferCompensation,
  getDefaultResponsibilities,
  isCommissionEligibleDesignation,
  normalizeDesignationDisplay,
  resolveRoleCategory,
  resolveShiftDetailsFromProfile,
  shortBranchName,
  validateOfferLetterData,
  type OfferCompensationBreakdown,
  type OfferValidationResult,
} from './offer-letter-compensation';

export interface OfferLetterConfig {
  // Company
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  refNo: string;
  issueDate: string;
  // Employment
  designation: string;
  primaryBranchName: string;
  dateOfJoining: string;
  workingDays: string;
  shiftTimings: string;
  dailyWorkingHours: string;
  dailyMinutes: number;
  weeklyOff: string;
  responsibilities: string[];
  includeCommission: boolean;
  ptCommissionPercentage: number | null;
  // Terms
  probationPeriod: string;
  serviceAgreement: string;
  noticePeriod: string;
  // Signatory
  signatoryName: string;
  signatoryTitle: string;
  additionalNotes: string;
  originUrl: string;
}

const escapeHtml = (value: unknown): string => {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/** Builds a deterministic offer reference number from employee code/id. */
export const buildDefaultOfferRefNo = (trainer: Trainer): string => {
  const year = dayjs().format('YYYY');
  const rawCode = (
    trainer.employeeCode ||
    trainer.onboarding?.employeeCode ||
    trainer.id ||
    '001'
  )
    .replace(/[^a-zA-Z0-9-]/g, '')
    .toUpperCase();
  return `GOF/OL/${year}/${rawCode}`;
};

/** Resolves primary branch object for a trainer when branch list is available. */
export const resolvePrimaryBranch = (
  trainer: Trainer,
  branchById?: Record<string, Branch>,
): Branch | undefined => {
  const ob = trainer.onboarding;
  const primaryBranchId =
    ob?.primaryBranchId ||
    trainer.primaryBranchId ||
    ob?.assignedBranchIds?.[0] ||
    trainer.branchId;
  return primaryBranchId ? branchById?.[primaryBranchId] : undefined;
};

/** Fills the offer letter from the employee's onboarding profile and branch. */
export const buildInitialOfferConfig = ({
  trainer,
  branchNameById,
  branchById,
  signatoryName,
  signatoryTitle,
  originUrl,
}: {
  trainer: Trainer;
  branchNameById: Record<string, string>;
  branchById?: Record<string, Branch>;
  signatoryName?: string;
  signatoryTitle?: string;
  originUrl?: string;
}): OfferLetterConfig => {
  const ob = trainer.onboarding;
  const primaryBranch = resolvePrimaryBranch(trainer, branchById);
  const primaryBranchId =
    ob?.primaryBranchId ||
    trainer.primaryBranchId ||
    ob?.assignedBranchIds?.[0] ||
    trainer.branchId;

  const branchAddressParts = [
    primaryBranch?.address?.trim(),
    primaryBranch?.city && !/^[a-z]{1,2}$/i.test(primaryBranch.city.trim())
      ? primaryBranch.city.trim()
      : '',
  ].filter(Boolean);

  const designation = normalizeDesignationDisplay(ob?.designation, trainer);
  const shift = resolveShiftDetailsFromProfile(trainer);

  let probationPeriod = '3 months';
  if (ob?.probationEndDate && ob?.dateOfJoining) {
    const months = Math.max(
      1,
      dayjs(ob.probationEndDate).diff(dayjs(ob.dateOfJoining), 'month'),
    );
    probationPeriod = `${months} ${months === 1 ? 'month' : 'months'}`;
  }

  const tc = ob?.trainerCommission;
  const ptPct =
    tc?.ptCommissionPercentage ??
    (tc?.commissionMethod === 'percentage_of_package' ? tc.commissionValue ?? null : null);

  return {
    companyName: 'Game On Fitness',
    companyAddress: branchAddressParts.join(', '),
    companyPhone: primaryBranch?.phone?.trim() || '',
    refNo: buildDefaultOfferRefNo(trainer),
    issueDate: dayjs().format('YYYY-MM-DD'),
    designation,
    primaryBranchName: shortBranchName(
      (primaryBranchId && branchNameById[primaryBranchId]) || trainer.branchName || '',
    ),
    dateOfJoining: ob?.dateOfJoining ? dayjs(ob.dateOfJoining).format('YYYY-MM-DD') : '',
    workingDays: shift.workingDays,
    shiftTimings: shift.shiftTimings,
    dailyWorkingHours: shift.dailyWorkingHours,
    dailyMinutes: shift.dailyMinutes,
    weeklyOff: shift.weeklyOff,
    responsibilities: getDefaultResponsibilities(designation, trainer),
    includeCommission: isCommissionEligibleDesignation(designation, trainer) && ptPct != null,
    ptCommissionPercentage: ptPct,
    probationPeriod,
    serviceAgreement: '2 years',
    noticePeriod: '60 days',
    signatoryName: signatoryName?.trim() || '',
    signatoryTitle: signatoryTitle?.trim() || 'Authorized Signatory',
    additionalNotes: '',
    originUrl: originUrl ?? (typeof window !== 'undefined' ? window.location.origin : ''),
  };
};

/** Works out the yearly cost to company and lists what is still missing. */
export const evaluateOfferLetterState = ({
  trainer,
  branchById,
  config,
}: {
  trainer: Trainer;
  branchById?: Record<string, Branch>;
  config: OfferLetterConfig;
}): {
  compensation: OfferCompensationBreakdown;
  validation: OfferValidationResult;
} => {
  const compensation = computeOfferCompensation(
    trainer,
    resolvePrimaryBranch(trainer, branchById),
  );
  const validation = validateOfferLetterData({
    ...config,
    employeeName: trainer.name,
    compensation,
  });
  if (
    !config.includeCommission &&
    resolveRoleCategory(config.designation, trainer) === 'personal_trainer'
  ) {
    validation.warnings.push({
      section: 'Commission',
      field: 'ptCommissionPercentage',
      message: 'No PT commission is set, so the terms do not mention commission.',
    });
  }
  return { compensation, validation };
};

/** "9h / day" → "9 hours a day including breaks (09:30 AM – 06:30 PM)" */
export const workingHoursText = (config: OfferLetterConfig): string => {
  const hours = config.dailyWorkingHours
    .replace(/\s*\/\s*day/, ' a day')
    .replace(/(\d+)\s*h\b/, (_, n) => `${n} ${n === '1' ? 'hour' : 'hours'}`)
    .replace(/(\d+)\s*m\b/, '$1 minutes');
  return `${hours} including breaks (${config.shiftTimings})`;
};

/** The points under "Duties" in the letter, also listed in the email. */
export const keyTerms = (config: OfferLetterConfig): string[] =>
  [
    config.serviceAgreement.trim() && `Service agreement: ${config.serviceAgreement.trim()}`,
    `Working hours: ${workingHoursText(config)}`,
    config.weeklyOff && `Weekly off: ${config.weeklyOff}`,
  ].filter(Boolean) as string[];

const text = (value: string, label: string): string =>
  value.trim()
    ? escapeHtml(value.trim())
    : `<span class="missing">[${escapeHtml(label)}]</span>`;

const day = (value: string, pattern: string, label: string): string =>
  text(value ? dayjs(value).format(pattern) : '', label);

/** CSS strings in @page cannot hold a raw quote, backslash or line break. */
const cssText = (value: string) => value.replace(/["\\<>\r\n]/g, ' ');

const buildDocument = ({
  title,
  config,
  headerLeft,
  body,
}: {
  title: string;
  config: OfferLetterConfig;
  headerLeft: string;
  body: string;
}): string => `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap"
  />
  <style>
    @page {
      size: A4 portrait;
      margin: 20mm 20mm 18mm;
      @top-left { content: "${cssText(headerLeft)}"; font: 500 8pt 'Outfit', sans-serif; color: #6b7280; }
      @bottom-left { content: "Document Classification: Confidential"; font: 500 8pt 'Outfit', sans-serif; color: #6b7280; }
      @bottom-right { content: counter(page) " / " counter(pages); font: 500 8pt 'Outfit', sans-serif; color: #6b7280; }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font: 400 11pt/1.6 'Outfit', system-ui, sans-serif;
      color: #16181f;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .document { max-width: 794px; margin: 0 auto; padding: 40px 56px; }
    @media print { .document { max-width: none; padding: 0; } }
    .letterhead {
      display: flex;
      align-items: center;
      gap: 14px;
      padding-bottom: 14px;
      border-bottom: 1.5pt solid #ff5000;
    }
    .letterhead img { width: 52px; height: 52px; object-fit: contain; }
    .letterhead strong { display: block; font-size: 16pt; line-height: 1.2; }
    .letterhead span { display: block; font-size: 9pt; line-height: 1.4; color: #4b5563; }
    h1 { margin: 26px 0 20px; font-size: 16pt; font-weight: 700; text-align: center; }
    p { margin: 0 0 12px; }
    ol { margin: 0 0 16px; padding-left: 22px; }
    ol li { margin-bottom: 4px; }
    .ref { color: #4b5563; font-size: 10pt; }
    .sign { margin-top: 28px; break-inside: avoid; }
    .sign-space { height: 56px; }
    .missing { color: #b91c1c; background: #fef2f2; font-weight: 600; padding: 0 4px; }
    .terms { font-size: 10pt; line-height: 1.55; }
    .terms h2 { margin: 16px 0 4px; font-size: 10.5pt; font-weight: 700; break-after: avoid; }
    .terms p { margin: 0 0 8px; orphans: 3; widows: 3; }
    .terms ul { margin: 0 0 8px; padding-left: 20px; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 24px; break-inside: avoid; }
    .signatures p { margin: 0 0 4px; }
    .signatures .sign-space { border-bottom: 0.75pt solid #6b7280; margin-bottom: 8px; }
  </style>
</head>
<body>
  <div class="document">
    <header class="letterhead">
      <img src="${escapeHtml(config.originUrl)}/logo-256.webp" alt="" />
      <div>
        <strong>${text(config.companyName, 'Company name')}</strong>
        <span>${text(config.companyAddress, 'Branch address')}</span>
        <span>${text(config.companyPhone, 'Contact number')}</span>
      </div>
    </header>
    ${body}
  </div>
</body>
</html>`;

/** The one-page offer letter. */
export const buildOfferLetterHtml = ({
  trainer,
  branchById,
  config,
}: {
  trainer: Trainer;
  branchById?: Record<string, Branch>;
  config: OfferLetterConfig;
}): string => {
  const { compensation } = evaluateOfferLetterState({ trainer, branchById, config });
  const annual = Math.round(compensation.annualCtc);
  const notes = config.additionalNotes.trim();

  return buildDocument({
    title: `Offer Letter — ${trainer.name}`,
    config,
    headerLeft: '',
    body: `
    <h1>Offer Letter</h1>
    <p>Date: ${day(config.issueDate, 'DD-MM-YYYY', 'Date')}<br /><span class="ref">Ref: ${text(config.refNo, 'Reference number')}</span></p>
    <p>Dear ${text(trainer.name, 'Employee name')},</p>
    <p>Congratulations on being selected for a career with ${text(config.companyName, 'Company name')}.</p>
    <p>
      We are pleased to appoint you as <strong>${text(config.designation, 'Designation')}</strong> at our
      ${text(config.primaryBranchName, 'Branch')} branch. You will be under probation for
      ${text(config.probationPeriod, 'Probation period')} from the date of joining.
    </p>
    <p>
      Your annual cost to company will be <strong>INR ${annual.toLocaleString('en-IN')}</strong>
      (INR ${escapeHtml(amountInWords(annual))} only).
    </p>
    <p>Your date of joining will be <strong>${day(config.dateOfJoining, 'DD-MM-YYYY, dddd', 'Date of joining')}</strong>.</p>
    <p><strong>Duties:</strong></p>
    <ol>${keyTerms(config).map((term) => `<li>${escapeHtml(term)}</li>`).join('')}</ol>
    ${notes ? `<p>${escapeHtml(notes).replace(/\n/g, '<br />')}</p>` : ''}
    <p>The Terms and Conditions of Employment that come with this letter are part of this offer.</p>
    <p>We look forward to your joining us on the specified date.</p>
    <div class="sign">
      <p>Regards,</p>
      <div class="sign-space"></div>
      <p><strong>${text(config.signatoryName, 'Signatory name')}</strong><br />${text(config.signatoryTitle, 'Signatory designation')}<br />${text(config.companyName, 'Company name')}</p>
    </div>`,
  });
};

type Clause = { title: string; body: string[]; points?: string[]; numbered?: boolean };

const buildClauses = (config: OfferLetterConfig): Clause[] => {
  const service = config.serviceAgreement.trim();
  const clauses: Array<Clause | false> = [
    {
      title: 'Duties',
      body: [
        `The Employee will carry out all work of the position of ${config.designation}, and other related work asked for by the Company. This includes:`,
      ],
      points: config.responsibilities.map((item) => item.trim()).filter(Boolean),
    },
    {
      title: 'Engagement',
      body: [
        `The Employee will work ${workingHoursText(config)}${config.workingDays ? `, on ${config.workingDays}` : ''}, as per the Company rules. Weekly off: ${config.weeklyOff}. Attendance must be recorded in the Company's attendance system.`,
      ],
    },
    {
      title: 'Term',
      body: [
        `This Agreement starts on ${dayjs(config.dateOfJoining).format('DD-MM-YYYY')}${service ? ` and includes a service agreement of ${service}` : ''}, after which it will be reviewed or revised. The term may be extended with mutual consent. The first ${config.probationPeriod} will be a probation period.`,
      ],
    },
    config.includeCommission && {
      title: 'Personal Training Commission',
      body: [
        `The Employee will receive a commission of ${config.ptCommissionPercentage}% on eligible personal training packages. It is calculated on the amount collected without GST, after discounts and refunds, for sessions completed and recorded in the Company's system.`,
      ],
    },
    {
      title: 'Place of Work',
      body: [
        `The place of work will at first be the ${config.primaryBranchName} branch. It can be changed to any other branch as per the needs of the Company, and the Employee will abide by that decision. The Employee will travel at their own cost from residence to the place of work and back.`,
      ],
    },
    {
      title: 'Non-Compete',
      body: [
        'The Employee will not solicit, or take up any work with, members or prospects introduced by the Company, during this engagement and for 24 months after this Agreement ends. This includes offering them personal training outside the Company.',
      ],
    },
    {
      title: 'Covenant of Nondisclosure',
      body: [
        'The Employee shall not, at any time during or after the term of this Agreement, directly or indirectly disclose to any person or organization, or use for their own benefit or the benefit of others, any information acquired from the Company, without the prior written consent of an authorized officer of the Company.',
        'This includes member names, contact details, health and body details, photos, payments, prices, business plans, staff details and login details of the Company.',
      ],
    },
    {
      title: 'Rights to Work',
      body: [
        "Any work created by the Employee as part of their services for the Company belongs to the Company. This includes workout and diet plans, training programs, photos, videos, social media content, designs, documents and reports. The Company may use, change or combine this work as it sees fit, whether or not the Employee is still working with the Company.",
        "The Employee assigns to the Company all rights in such work, and will sign any document reasonably needed to confirm this, at the Company's expense. The Employee will not seek copyright, trademark or other protection for it in their own name. These obligations continue after this Agreement ends.",
        'The Employee shall return all material and documents belonging to the Company within seven (7) days of any request, or when the engagement ends, whichever is first.',
      ],
    },
    {
      title: 'Legal Relief',
      body: [
        'If the Employee breaches, or threatens to breach, any of the terms in this Agreement, the damage to the Company will be difficult to measure. The Company may therefore apply to a competent court for an order to stop the breach, in addition to any other relief available in law.',
        'If a court finds any of these terms invalid or too wide, that term shall apply to the greatest extent the court allows, and the other terms shall remain in force.',
      ],
    },
    {
      title: 'Adherence to Laws',
      body: [
        'The Employee will not do, cause or permit any activity that is illegal under the laws of India while carrying out their duties.',
        'The Employee agrees to inform the Company immediately of any demand or request for a bribe, or anything of value, relating to their work.',
      ],
    },
    {
      title: 'Miscellaneous',
      numbered: true,
      body: [
        'Cooperation. The Employee will sign and deliver any further documents reasonably required by the Company to carry out this Agreement.',
        'Amendments. This Agreement replaces all earlier agreements between the parties on this subject. Any change must be in writing and signed by the Employee and an authorized officer of the Company.',
        'Assignment. The Employee cannot transfer this Agreement to anyone else. If the Employee dies during this Agreement, the obligations of the Company end, other than salary already earned and dues payable under law.',
        'Governing Law. This Agreement shall be governed by the laws of India and the State of Karnataka.',
        'Waiver of Breach. If either party does not act on a breach, it does not change any term and does not stop that party from acting on a later breach.',
        'Company Property. All Company property held by the Employee, including keys, access cards, uniforms, equipment, devices, documents and member records, must be returned on demand or when this Agreement ends, whichever is first.',
        'Warranty. The Employee confirms that all services will be performed in a professional manner and to the highest standards of safety. Both the Company and the Employee will keep this Agreement confidential.',
      ],
    },
    {
      title: 'Termination',
      body: [
        `(a) The Employee may end this Agreement at any time by giving not less than ${config.noticePeriod} of written notice to the Company.`,
        `(b) During the notice period of ${config.noticePeriod}, the Employee agrees to work at the same high standard as in the rest of their time at the Company.`,
        '(c) The Company can end the employment without notice if the Employee is found indulging in malpractice, breach of this Agreement or misbehaviour.',
      ],
    },
  ];
  return clauses.filter((clause): clause is Clause => Boolean(clause));
};

/** The Terms & Conditions document the employee signs and returns. */
export const buildTermsHtml = ({
  trainer,
  config,
}: {
  trainer: Trainer;
  config: OfferLetterConfig;
}): string => {
  const clauses = buildClauses(config)
    .map(({ title, body, points, numbered }, index) => {
      const number = index + 1;
      const lines = body
        .map((line, i) => `<p>${numbered ? `${number}.${i + 1} ` : ''}${escapeHtml(line)}</p>`)
        .join('');
      const list = points?.length
        ? `<ul>${points.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul>`
        : '';
      return `<section><h2>${number}. ${escapeHtml(title)}</h2>${lines}${list}</section>`;
    })
    .join('');

  return buildDocument({
    title: `Terms and Conditions — ${trainer.name}`,
    config,
    headerLeft: 'GOF/HR/T&C/001',
    body: `
    <h1>Terms and Conditions of Employment</h1>
    <div class="terms">
      <p>Dear ${text(trainer.name, 'Employee name')},</p>
      <p>
        ${text(config.companyName, 'Company name')} (the “Company”) hereby appoints you (the “Employee”) as
        ${text(config.designation, 'Designation')}, and you agree to work for the Company on the terms and
        conditions below from ${day(config.dateOfJoining, 'DD-MM-YYYY', 'Date of joining')}.
      </p>
      ${clauses}
      <div class="signatures">
        <div>
          <p><strong>For ${text(config.companyName, 'Company name')}</strong></p>
          <div class="sign-space"></div>
          <p>${text(config.signatoryName, 'Signatory name')}</p>
          <p>${text(config.signatoryTitle, 'Signatory designation')}</p>
          <p>Date:</p>
        </div>
        <div>
          <p><strong>Read, understood and accepted</strong></p>
          <div class="sign-space"></div>
          <p>${text(trainer.name, 'Employee name')}</p>
          <p>${text(config.designation, 'Designation')}</p>
          <p>Date:</p>
        </div>
      </div>
    </div>`,
  });
};
