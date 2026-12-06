import type { DemoPreset } from '../types/audit';

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'deposit-fee-scam',
    name: 'Deposit Fee Scam',
    tag: 'Accenture spoof · Gmail · ₹1,499 deposit',
    expectedRisk: 'high',
    input: {
      companyName: 'Accenture India',
      senderEmail: 'accenture.campus.hrdesk@gmail.com',
      roleStipend: 'Software Engineering Intern · ₹35,000/month',
      websiteUrl: 'https://bit.ly/accenture-intern-slot',
      offerBody: `Dear Candidate,

Congratulations! Your resume has been shortlisted and you are selected directly based on your profile for the Software Engineering Internship (Remote) with Accenture India at a monthly stipend of ₹35,000/month. No interview required due to urgent Q4 project allocation.

To confirm your internship seat and activate your employee portal ID, you must pay a refundable security deposit of ₹1,499 via UPI ID accenture.onboarding.pay@okaxis within 12 hours. The deposit will be refunded along with your first stipend.

After completing the transfer, send your payment screenshot and college ID on WhatsApp on +91 98401 22719 immediately to confirm your slot. If payment is not received within 12 hours, your slot will be automatically cancelled and reassigned to the next waitlisted applicant.

Regards,
Campus Onboarding Desk
Accenture Talent Team`,
    },
  },
  {
    id: 'mnc-domain-spoof',
    name: 'MNC Domain Spoof',
    tag: 'Infosys lookalike · Aadhaar/PAN · Telegram',
    expectedRisk: 'high',
    input: {
      companyName: 'Infosys Limited',
      senderEmail: 'onboarding@infosys-careerportal.in',
      roleStipend: 'Data Analyst Intern · ₹28,000/month',
      websiteUrl: 'https://infosys-careerportal.in/intern-verify',
      offerBody: `Dear Applicant,

We are pleased to issue your provisional internship offer for the Data Analyst Intern position at Infosys Limited (6 months, Work From Home).

Because this is a direct selection batch with limited seats remaining, please complete asset dispatch and identity verification within 24 hours by messaging our HR coordinator on Telegram (@Infosys_HR_Desk_IN):
1. Submit clear scans of your Aadhaar card, PAN card, and bank account details on Telegram or at https://infosys-careerportal.in/intern-verify.
2. Remit ₹2,200 toward laptop courier insurance and asset dispatch charges so our logistics partner can ship your MacBook Pro before Monday.

Failure to complete verification before 6 PM today will result in your offer being revoked without further notice.

Sincerely,
Infosys Virtual Onboarding Cell`,
    },
  },
  {
    id: 'pay-to-work-trap',
    name: 'Pay-to-Work Trap',
    tag: 'Unpaid role · ₹3,500 mandatory training fee',
    expectedRisk: 'high',
    input: {
      companyName: 'NexaScale Digital Solutions',
      senderEmail: 'internships@nexascale-careers.site',
      roleStipend: 'Full-Stack Web Intern · Unpaid (Guaranteed PPO)',
      websiteUrl: 'https://nexascale-careers.site/apply',
      offerBody: `Hello Student,

Congratulations, you have been selected for immediate joining in our 8-week Unpaid Internship Program in Full-Stack Web Development with a 100% placement guarantee and guaranteed PPO upon completion!

To enroll in the cohort and unlock project repositories, all selected interns must pay ₹3,500 as a mandatory training fee and completion certificate charges via PhonePe or Google Pay to our enrollment form (https://forms.gle/nexascale-fee-2026).

Seats are allocated on a first-come-first-served basis and this batch closes within 18 hours. Message our WhatsApp support desk once you complete the mandatory training fee to receive your offer letter PDF.

Best,
Internship Coordination Team
NexaScale Digital Solutions`,
    },
  },
  {
    id: 'legitimate-offer',
    name: 'Legitimate Offer',
    tag: 'Razorpay corporate domain · Multi-round · Zero fee',
    expectedRisk: 'low',
    input: {
      companyName: 'Razorpay',
      senderEmail: 'campus-recruiting@razorpay.com',
      roleStipend: 'Frontend Engineering Intern · ₹45,000/month',
      websiteUrl: 'https://razorpay.com/jobs/',
      offerBody: `Hi Ananya,

Following your performance in the online coding test and two technical rounds with the Checkout Engineering panel, we are pleased to offer you the Frontend Engineering Intern position at Razorpay (Bengaluru / Hybrid) for 6 months starting January 2027.

Offer Summary:
- Job Requisition ID: RZP-2027-FE-418
- Monthly Stipend: ₹45,000/month
- Reporting Manager: Karthik Menon, Staff Frontend Engineer
- Equipment: Company-issued laptop provided at no cost during onboarding

Please review the attached offer letter carefully. You have 5 business days (until Friday, 5:00 PM IST) to accept via our official careers portal or reach out if you have any questions about the team or deliverables.

Important Note: Razorpay follows a strict zero-fee hiring policy and does not charge any fee, security deposit, or training cost at any stage of recruitment or onboarding. All official onboarding documents will be collected exclusively through our verified HR portal after acceptance.

Warm regards,
Meera Nair
University Recruiting, Razorpay
campus-recruiting@razorpay.com`,
    },
  },
];
