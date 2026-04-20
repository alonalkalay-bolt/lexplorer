// --- THE STATIC BOK DATA (derived from official AIGP BoK V2.0.0) ---
// Data provenance and authenticity preserved - DO NOT MODIFY

export const BOK_DATA = [
    {
        id: "DI",
        title: "Domain I: Understanding the foundations of AI governance",
        competencies: [
            {
                id: "I.A",
                title: "Understand what AI is and why it needs governance",
                indicators: [
                    "Know the generally accepted definitions and types of AI.",
                    "Identify the types of risks and harms posed by AI to individuals, groups, organizations and society.",
                    "Identify the unique characteristics of AI that require a comprehensive approach to governance."
                ]
            },
            {
                id: "I.B",
                title: "Establish and communicate expectations for governance",
                indicators: [
                    "Identify and apply the common principles of responsible AI.",
                    "Define roles and responsibilities for AI governance stakeholders.",
                    "Establish cross-functional collaboration in the AI governance program.",
                    "Create and deliver a training and awareness program to all stakeholders."
                ]
            },
            {
                id: "I.C",
                title: "Establish policies and procedures to apply throughout the AI life cycle",
                indicators: [
                    "Differentiate approaches to AI governance based upon company size, maturity, industry, etc.",
                    "Identify differences among AI developers, deployers and users from a governance perspective.",
                    "Create and implement policies to ensure oversight and accountability across all AI life cycle stages.",
                    "Evaluate and update existing data privacy and security policies for AI.",
                    "Create and implement policies to manage third-party risk."
                ]
            }
        ]
    },
    {
        id: "DII",
        title: "Domain II: Understanding how laws, standards and frameworks apply to AI",
        competencies: [
            {
                id: "II.A",
                title: "Understand how existing data privacy laws apply to AI",
                indicators: [
                    "Understand how notice, choice, consent, and purpose limitation requirements apply to AI.",
                    "Understand how data minimization and privacy by design requirements apply to AI.",
                    "Understand how obligations on data controllers apply to AI.",
                    "Understand the requirements that apply to sensitive or special categories of data."
                ]
            },
            {
                id: "II.B",
                title: "Understand how other types of existing laws apply to AI",
                indicators: [
                    "Understand how intellectual property laws apply to AI.",
                    "Understand how non-discrimination laws apply to AI.",
                    "Understand how consumer protection laws apply to AI.",
                    "Understand how product liability laws apply to AI."
                ]
            },
            {
                id: "II.C",
                title: "Understand the main elements of the EU AI Act",
                indicators: [
                    "Understand the risk classification framework for AI.",
                    "Understand the key requirements for high-risk, limited-risk and minimal-risk AI.",
                    "Understand the distinct requirements for general purpose AI models.",
                    "Understand the enforcement framework and penalties for non-compliance.",
                    "Understand the differences in requirements based on organizational context."
                ]
            },
            {
                id: "II.D",
                title: "Understand the main industry standards and tools that apply to AI",
                indicators: [
                    "Understand the OECD principles, framework, policies and recommended practices.",
                    "Understand Executive Order 14110 and implementation efforts.",
                    "Understand the NIST AI Risk Management Framework and Playbook.",
                    "Understand the NIST ARIA program.",
                    "Understand the core ISO AI standards (i.e., 22989 and 42001)."
                ]
            }
        ]
    },
    {
        id: "DIII",
        title: "Domain III: Understanding how to govern AI development",
        competencies: [
            {
                id: "III.A",
                title: "Govern the designing and building of the AI model",
                indicators: [
                    "Define the business context and use case of the AI model.",
                    "Perform or review an impact assessment on the AI model.",
                    "Identify laws that apply to the AI model.",
                    "Apply the policies, procedures, best practices and ethical considerations to designing and building.",
                    "Identify and manage the internal and external risks related to designing and building.",
                    "Document the designing and building process."
                ]
            },
            {
                id: "III.B",
                title: "Govern the collection and use of data in training and testing the AI model",
                indicators: [
                    "Establish and follow the requirements for data governance.",
                    "Establish and document data lineage and provenance.",
                    "Plan and perform training and testing of the AI model.",
                    "Identify and manage issues and risks during training and testing.",
                    "Document the training and testing process."
                ]
            },
            {
                id: "III.C",
                title: "Govern the release, monitoring and maintenance of the AI model",
                indicators: [
                    "Assess readiness and prepare for release into production.",
                    "Conduct continuous monitoring of the AI model.",
                    "Conduct periodic activities to assess the AI model's performance, reliability and safety.",
                    "Manage and document incidents, issues and risks.",
                    "Collaborate with stakeholders to understand why incidents arise.",
                    "Make public disclosures to meet transparency obligations."
                ]
            }
        ]
    },
    {
        id: "DIV",
        title: "Domain IV: Understanding how to govern AI deployment and use",
        competencies: [
            {
                id: "IV.A",
                title: "Evaluate key factors and risks relevant to the decision to deploy",
                indicators: [
                    "Understand the context of the AI use case.",
                    "Understand the differences in AI model types.",
                    "Understand the differences in AI deployment options."
                ]
            },
            {
                id: "IV.B",
                title: "Perform key activities to assess the AI model",
                indicators: [
                    "Perform or review an impact assessment on the selected AI model.",
                    "Identify laws that apply to the AI model.",
                    "Identify and evaluate key terms and risks in the vendor or open source agreement.",
                    "Identify and understand issues that are unique to a company deploying its own proprietary AI model."
                ]
            },
            {
                id: "IV.C",
                title: "Govern the deployment and use of the AI model",
                indicators: [
                    "Apply the policies, procedures, best practices and ethical considerations to deployment.",
                    "Conduct continuous monitoring of the AI model.",
                    "Conduct periodic activities to assess the AI model's performance.",
                    "Document incidents, issues, risks and post-market monitoring plans.",
                    "Forecast and reduce risks of secondary or unintended uses.",
                    "Establish external communication plans.",
                    "Create and implement a policy to deactivate or localize an AI model."
                ]
            }
        ]
    }
];
