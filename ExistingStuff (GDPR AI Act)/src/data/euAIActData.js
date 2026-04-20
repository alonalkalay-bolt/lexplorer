// EU AI Act Complete Data - Regulation (EU) 2024/1689
// This file contains the complete structured content of the EU AI Act
// Source: Official Journal version of 13 June 2024
// Reference: https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202401689

// =============================================================================
// METADATA
// =============================================================================
export const euAIActMetadata = {
    title: "Regulation (EU) 2024/1689 - Artificial Intelligence Act",
    shortTitle: "EU AI Act",
    officialReference: "OJ L 2024/1689, 12.7.2024",
    dateOfAdoption: "13 June 2024",
    dateOfEntry: "1 August 2024",
    dateOfApplication: "2 August 2026",
    totalRecitals: 180,
    totalArticles: 113,
    totalChapters: 13,
    totalAnnexes: 13,
    eurLexUrl: "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202401689"
};

// =============================================================================
// RELATED RECITALS MAPPINGS
// Maps articles to their suitable/related recitals based on reference site
// =============================================================================
export const articleRecitalMappings = {
    1: [1, 2, 3, 4, 5, 6],
    2: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
    3: [12, 13, 14, 15, 16, 17, 18, 19],
    4: [20],
    5: [28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45],
    6: [46, 47, 48, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63],
    7: [46, 47],
    8: [42, 43],
    9: [43, 65],
    10: [44, 45, 67, 68, 69, 70, 71],
    11: [71],
    12: [46, 72],
    13: [47, 72],
    14: [48, 49, 73, 74],
    15: [50, 74, 75],
    16: [64, 76],
    17: [77, 78],
    18: [71],
    19: [79],
    20: [79],
    21: [79],
    22: [79],
    23: [79],
    24: [80],
    25: [80, 81],
    26: [82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95],
    27: [96],
    28: [97],
    29: [98],
    30: [99],
    31: [99],
    32: [99],
    33: [99],
    34: [99],
    35: [99],
    36: [99],
    37: [99],
    38: [99],
    39: [99],
    40: [99],
    41: [99],
    42: [99],
    43: [99, 100],
    44: [99],
    45: [99],
    46: [99],
    47: [120, 121],
    48: [121],
    49: [122, 123, 124, 125],
    50: [117, 132, 133, 134],
    51: [91, 92, 93, 94, 95, 96, 97, 108, 109, 110, 111],
    52: [111],
    53: [97, 98, 99, 100, 101],
    54: [102],
    55: [103, 104, 105],
    56: [106],
    57: [114, 115, 116],
    58: [114],
    59: [59, 106, 114],
    60: [114],
    61: [114],
    62: [114],
    63: [114],
    64: [151, 152],
    65: [153, 154, 155],
    66: [149],
    67: [149],
    68: [149],
    69: [149],
    70: [156],
    71: [122, 123, 124, 125],
    72: [139],
    73: [139],
    74: [139],
    75: [139],
    76: [139],
    77: [139],
    78: [139],
    79: [158, 159, 160],
    80: [158],
    81: [158],
    82: [158],
    83: [158],
    84: [158],
    85: [158],
    86: [158],
    87: [158],
    88: [158],
    89: [158],
    90: [158],
    91: [158],
    92: [158],
    93: [158],
    94: [158],
    95: [158],
    96: [119],
    97: [173],
    98: [174],
    99: [142, 143, 144, 145, 146],
    100: [144],
    101: [144],
    102: [147],
    103: [148],
    104: [147],
    105: [147],
    106: [147],
    107: [147],
    108: [147],
    109: [147],
    110: [147],
    111: [148],
    112: [148],
    113: [170, 171, 177, 178, 179, 180]
};

// Maps annexes to their suitable recitals
export const annexRecitalMappings = {
    1: [50, 51],
    2: [33],
    3: [48, 52, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63],
    4: [],
    5: [],
    6: [],
    7: [],
    8: [],
    9: [],
    10: [],
    11: [101],
    12: [101],
    13: [111]
};

// =============================================================================
// CHAPTERS STRUCTURE
// =============================================================================
export const chapters = [
    {
        number: "I",
        romanNumeral: "I",
        title: "General Provisions",
        articleRange: [1, 4],
        sections: []
    },
    {
        number: "II",
        romanNumeral: "II",
        title: "Prohibited AI Practices",
        articleRange: [5, 5],
        sections: []
    },
    {
        number: "III",
        romanNumeral: "III",
        title: "High-Risk AI Systems",
        articleRange: [6, 49],
        sections: [
            { number: 1, title: "Classification of AI Systems as High-Risk", articleRange: [6, 7] },
            { number: 2, title: "Requirements for High-Risk AI Systems", articleRange: [8, 15] },
            { number: 3, title: "Obligations of Providers and Deployers", articleRange: [16, 27] },
            { number: 4, title: "Notifying Authorities and Notified Bodies", articleRange: [28, 39] },
            { number: 5, title: "Standards, Conformity Assessment, Certificates, Registration", articleRange: [40, 49] }
        ]
    },
    {
        number: "IV",
        romanNumeral: "IV",
        title: "Transparency Obligations",
        articleRange: [50, 50],
        sections: []
    },
    {
        number: "V",
        romanNumeral: "V",
        title: "General-Purpose AI Models",
        articleRange: [51, 56],
        sections: [
            { number: 1, title: "Classification Rules", articleRange: [51, 52] },
            { number: 2, title: "Obligations for Providers", articleRange: [53, 54] },
            { number: 3, title: "Obligations for Systemic Risk Models", articleRange: [55, 56] }
        ]
    },
    {
        number: "VI",
        romanNumeral: "VI",
        title: "Measures in Support of Innovation",
        articleRange: [57, 63],
        sections: []
    },
    {
        number: "VII",
        romanNumeral: "VII",
        title: "Governance",
        articleRange: [64, 71],
        sections: [
            { number: 1, title: "Governance at Union Level", articleRange: [64, 68] },
            { number: 2, title: "National Competent Authorities", articleRange: [69, 71] }
        ]
    },
    {
        number: "VIII",
        romanNumeral: "VIII",
        title: "EU Database for High-Risk AI Systems",
        articleRange: [71, 71],
        sections: []
    },
    {
        number: "IX",
        romanNumeral: "IX",
        title: "Post-Market Monitoring and Market Surveillance",
        articleRange: [72, 94],
        sections: [
            { number: 1, title: "Post-Market Monitoring", articleRange: [72, 73] },
            { number: 2, title: "Sharing of Information on Serious Incidents", articleRange: [73, 73] },
            { number: 3, title: "Enforcement", articleRange: [74, 94] }
        ]
    },
    {
        number: "X",
        romanNumeral: "X",
        title: "Codes of Conduct and Guidelines",
        articleRange: [95, 96],
        sections: []
    },
    {
        number: "XI",
        romanNumeral: "XI",
        title: "Delegation of Power and Committee Procedure",
        articleRange: [97, 98],
        sections: []
    },
    {
        number: "XII",
        romanNumeral: "XII",
        title: "Penalties",
        articleRange: [99, 101],
        sections: []
    },
    {
        number: "XIII",
        romanNumeral: "XIII",
        title: "Final Provisions",
        articleRange: [102, 113],
        sections: []
    }
];

// =============================================================================
// ANNEXES (All 13)
// =============================================================================
export const annexes = [
    {
        number: 1,
        title: "List of Union Harmonisation Legislation",
        shortTitle: "Union Harmonisation Legislation",
        relatedArticle: "Article 6(1)",
        content: `Section A – List of Union harmonisation legislation based on the New Legislative Framework

1. Directive 2006/42/EC of the European Parliament and of the Council of 17 May 2006 on machinery, and amending Directive 95/16/EC (OJ L 157, 9.6.2006, p. 24);
2. Directive 2009/48/EC of the European Parliament and of the Council of 18 June 2009 on the safety of toys (OJ L 170, 30.6.2009, p. 1);
3. Directive 2013/53/EU of the European Parliament and of the Council of 20 November 2013 on recreational craft and personal watercraft and repealing Directive 94/25/EC (OJ L 354, 28.12.2013, p. 90);
4. Directive 2014/33/EU of the European Parliament and of the Council of 26 February 2014 on the harmonisation of the laws of the Member States relating to lifts and safety components for lifts (OJ L 96, 29.3.2014, p. 251);
5. Directive 2014/34/EU of the European Parliament and of the Council of 26 February 2014 on the harmonisation of the laws of the Member States relating to equipment and protective systems intended for use in potentially explosive atmospheres (OJ L 96, 29.3.2014, p. 309);
6. Directive 2014/53/EU of the European Parliament and of the Council of 16 April 2014 on the harmonisation of the laws of the Member States relating to the making available on the market of radio equipment and repealing Directive 1999/5/EC (OJ L 153, 22.5.2014, p. 62);
7. Directive 2014/68/EU of the European Parliament and of the Council of 15 May 2014 on the harmonisation of the laws of the Member States relating to the making available on the market of pressure equipment (OJ L 189, 27.6.2014, p. 164);
8. Regulation (EU) 2016/424 of the European Parliament and of the Council of 9 March 2016 on cableway installations and repealing Directive 2000/9/EC (OJ L 81, 31.3.2016, p. 1);
9. Regulation (EU) 2016/425 of the European Parliament and of the Council of 9 March 2016 on personal protective equipment and repealing Council Directive 89/686/EEC (OJ L 81, 31.3.2016, p. 51);
10. Regulation (EU) 2016/426 of the European Parliament and of the Council of 9 March 2016 on appliances burning gaseous fuels and repealing Directive 2009/142/EC (OJ L 81, 31.3.2016, p. 99);
11. Regulation (EU) 2017/745 of the European Parliament and of the Council of 5 April 2017 on medical devices, amending Directive 2001/83/EC, Regulation (EC) No 178/2002 and Regulation (EC) No 1223/2009 and repealing Council Directives 90/385/EEC and 93/42/EEC (OJ L 117, 5.5.2017, p. 1);
12. Regulation (EU) 2017/746 of the European Parliament and of the Council of 5 April 2017 on in vitro diagnostic medical devices and repealing Directive 98/79/EC and Commission Decision 2010/227/EU (OJ L 117, 5.5.2017, p. 176).

Section B – List of other Union harmonisation legislation

13. Regulation (EC) No 300/2008 of the European Parliament and of the Council of 11 March 2008 on common rules in the field of civil aviation security and repealing Regulation (EC) No 2320/2002 (OJ L 97, 9.4.2008, p. 72);
14. Regulation (EU) No 168/2013 of the European Parliament and of the Council of 15 January 2013 on the approval and market surveillance of two- or three-wheel vehicles and quadricycles (OJ L 60, 2.3.2013, p. 52);
15. Regulation (EU) No 167/2013 of the European Parliament and of the Council of 5 February 2013 on the approval and market surveillance of agricultural and forestry vehicles (OJ L 60, 2.3.2013, p. 1);
16. Directive 2014/90/EU of the European Parliament and of the Council of 23 July 2014 on marine equipment and repealing Council Directive 96/98/EC (OJ L 257, 28.8.2014, p. 146);
17. Directive (EU) 2016/797 of the European Parliament and of the Council of 11 May 2016 on the interoperability of the rail system within the European Union (OJ L 138, 26.5.2016, p. 44);
18. Regulation (EU) 2018/858 of the European Parliament and of the Council of 30 May 2018 on the approval and market surveillance of motor vehicles and their trailers, and of systems, components and separate technical units intended for such vehicles, amending Regulations (EC) No 715/2007 and (EC) No 595/2009 and repealing Directive 2007/46/EC (OJ L 151, 14.6.2018, p. 1);
19. Regulation (EU) 2019/2144 of the European Parliament and of the Council of 27 November 2019 on type-approval requirements for motor vehicles and their trailers, and systems, components and separate technical units intended for such vehicles, as regards their general safety and the protection of vehicle occupants and vulnerable road users, amending Regulation (EU) 2018/858 of the European Parliament and of the Council and repealing Regulations (EC) No 78/2009, (EC) No 79/2009 and (EC) No 661/2009 of the European Parliament and of the Council and Commission Regulations (EC) No 631/2009, (EU) No 406/2010, (EU) No 672/2010, (EU) No 1003/2010, (EU) No 1005/2010, (EU) No 1008/2010, (EU) No 1009/2010, (EU) No 19/2011, (EU) No 109/2011, (EU) No 458/2011, (EU) No 65/2012, (EU) No 130/2012, (EU) No 347/2012, (EU) No 351/2012, (EU) No 1230/2012 and (EU) 2015/166 (OJ L 325, 16.12.2019, p. 1);
20. Regulation (EU) 2018/1139 of the European Parliament and of the Council of 4 July 2018 on common rules in the field of civil aviation and establishing a European Union Aviation Safety Agency, and amending Regulations (EC) No 2111/2005, (EC) No 1008/2008, (EU) No 996/2010, (EU) No 376/2014 and Directives 2014/30/EU and 2014/53/EU of the European Parliament and of the Council, and repealing Regulations (EC) No 552/2004 and (EC) No 216/2008 of the European Parliament and of the Council and Council Regulation (EEC) No 3922/91 (OJ L 212, 22.8.2018, p. 1), in so far as the design, production and placing on the market of aircrafts referred to in Article 2(1), points (a) and (b) thereof, where it concerns unmanned aircraft and their engines, propellers, parts and equipment to control them remotely, are concerned.`,
        summary: "Lists EU laws that standardize rules across member states covering machinery, toys, medical devices, vehicles, and more."
    },
    {
        number: 2,
        title: "List of Criminal Offences Referred to in Article 5(1)(h)(iii)",
        shortTitle: "Criminal Offences for Biometric Use",
        relatedArticle: "Article 5(1)(h)(iii)",
        content: `Criminal offences referred to in Article 5(1), first subparagraph, point (h)(iii):

– terrorism
– trafficking in human beings
– sexual exploitation of children, and child pornography
– illicit trafficking in narcotic drugs or psychotropic substances
– illicit trafficking in weapons, munitions or explosives
– murder, grievous bodily injury
– illicit trade in human organs or tissue
– illicit trafficking in nuclear or radioactive materials
– kidnapping, illegal restraint or hostage-taking
– crimes within the jurisdiction of the International Criminal Court
– unlawful seizure of aircraft or ships
– rape
– environmental crime
– organised or armed robbery
– sabotage
– participation in a criminal organisation involved in one or more of the offences listed above`,
        summary: "Lists criminal offences that allow use of real-time remote biometric identification in public spaces for law enforcement."
    },
    {
        number: 3,
        title: "High-Risk AI Systems Referred to in Article 6(2)",
        shortTitle: "High-Risk AI Use Cases",
        relatedArticle: "Article 6(2)",
        content: `High-risk AI systems pursuant to Article 6(2) are the AI systems listed in any of the following areas:

1. Biometrics, in so far as their use is permitted under relevant Union or national law:
(a) remote biometric identification systems. This shall not include AI systems intended to be used for biometric verification the sole purpose of which is to confirm that a specific natural person is the person he or she claims to be;
(b) AI systems intended to be used for biometric categorisation, according to sensitive or protected attributes or characteristics based on the inference of those attributes or characteristics;
(c) AI systems intended to be used for emotion recognition.

2. Critical infrastructure: AI systems intended to be used as safety components in the management and operation of critical digital infrastructure, road traffic, or in the supply of water, gas, heating or electricity.

3. Education and vocational training:
(a) AI systems intended to be used to determine access or admission or to assign natural persons to educational and vocational training institutions at all levels;
(b) AI systems intended to be used to evaluate learning outcomes, including when those outcomes are used to steer the learning process of natural persons in educational and vocational training institutions at all levels;
(c) AI systems intended to be used for the purpose of assessing the appropriate level of education that an individual will receive or will be able to access, in the context of or within educational and vocational training institutions at all levels;
(d) AI systems intended to be used for monitoring and detecting prohibited behaviour of students during tests in the context of or within educational and vocational training institutions at all levels.

4. Employment, workers management and access to self-employment:
(a) AI systems intended to be used for the recruitment or selection of natural persons, in particular to place targeted job advertisements, to analyse and filter job applications, and to evaluate candidates;
(b) AI systems intended to be used to make decisions affecting terms of work-related relationships, the promotion or termination of work-related contractual relationships, to allocate tasks based on individual behaviour or personal traits or characteristics or to monitor and evaluate the performance and behaviour of persons in such relationships.

5. Access to and enjoyment of essential private services and essential public services and benefits:
(a) AI systems intended to be used by public authorities or on behalf of public authorities to evaluate the eligibility of natural persons for essential public assistance benefits and services, including healthcare services, as well as to grant, reduce, revoke, or reclaim such benefits and services;
(b) AI systems intended to be used to evaluate the creditworthiness of natural persons or establish their credit score, with the exception of AI systems used for the purpose of detecting financial fraud;
(c) AI systems intended to be used for risk assessment and pricing in relation to natural persons in the case of life and health insurance;
(d) AI systems intended to evaluate and classify emergency calls by natural persons or to be used to dispatch, or to establish priority in the dispatching of, emergency first response services, including by police, firefighters and medical aid, as well as of emergency healthcare patient triage systems.

6. Law enforcement, in so far as their use is permitted under relevant Union or national law:
(a) AI systems intended to be used by or on behalf of law enforcement authorities, or by Union institutions, bodies, offices or agencies in support of law enforcement authorities or on their behalf to assess the risk of a natural person becoming the victim of criminal offences;
(b) AI systems intended to be used by or on behalf of law enforcement authorities or by Union institutions, bodies, offices or agencies in support of law enforcement authorities as polygraphs or similar tools;
(c) AI systems intended to be used by or on behalf of law enforcement authorities, or by Union institutions, bodies, offices or agencies, in support of law enforcement authorities to evaluate the reliability of evidence in the course of the investigation or prosecution of criminal offences;
(d) AI systems intended to be used by law enforcement authorities or on their behalf or by Union institutions, bodies, offices or agencies in support of law enforcement authorities for assessing the risk of a natural person offending or re-offending not solely on the basis of the profiling of natural persons as referred to in Article 3(4) of Directive (EU) 2016/680, or to assess personality traits and characteristics or past criminal behaviour of natural persons or groups;
(e) AI systems intended to be used by or on behalf of law enforcement authorities or by Union institutions, bodies, offices or agencies in support of law enforcement authorities for the profiling of natural persons as referred to in Article 3(4) of Directive (EU) 2016/680 in the course of the detection, investigation or prosecution of criminal offences.

7. Migration, asylum and border control management, in so far as their use is permitted under relevant Union or national law:
(a) AI systems intended to be used by or on behalf of competent public authorities or by Union institutions, bodies, offices or agencies as polygraphs or similar tools;
(b) AI systems intended to be used by or on behalf of competent public authorities or by Union institutions, bodies, offices or agencies to assess a risk, including a security risk, a risk of irregular migration, or a health risk, posed by a natural person who intends to enter or who has entered into the territory of a Member State;
(c) AI systems intended to be used by or on behalf of competent public authorities or by Union institutions, bodies, offices or agencies to assist competent public authorities for the examination of applications for asylum, visa or residence permits and for associated complaints with regard to the eligibility of the natural persons applying for a status, including related assessments of the reliability of evidence;
(d) AI systems intended to be used by or on behalf of competent public authorities, or by Union institutions, bodies, offices or agencies, in the context of migration, asylum or border control management, for the purpose of detecting, recognising or identifying natural persons, with the exception of the verification of travel documents.

8. Administration of justice and democratic processes:
(a) AI systems intended to be used by a judicial authority or on their behalf to assist a judicial authority in researching and interpreting facts and the law and in applying the law to a concrete set of facts, or to be used in a similar way in alternative dispute resolution;
(b) AI systems intended to be used for influencing the outcome of an election or referendum or the voting behaviour of natural persons in the exercise of their vote in elections or referenda. This does not include AI systems to the output of which natural persons are not directly exposed, such as tools used to organise, optimise or structure political campaigns from an administrative or logistical point of view.`,
        summary: "Lists use cases that qualify an AI system as 'high-risk' under the AI Act, subject to additional obligations."
    },
    {
        number: 4,
        title: "Technical Documentation Referred to in Article 11(1)",
        shortTitle: "Technical Documentation Requirements",
        relatedArticle: "Article 11(1)",
        content: `The technical documentation shall contain at least the following information:

1. General description of the AI system:
(a) intended purpose, provider name, version
(b) interaction with other hardware/software
(c) software/firmware versions and update requirements
(d) distribution forms (embedded, downloads, APIs)
(e) hardware requirements
(f) product photographs/illustrations if applicable
(g) user-interface description
(h) instructions for use

2. Detailed description of development process:
(a) development methods and steps
(b) design specifications, logic, algorithms
(c) system architecture
(d) data requirements and datasheets
(e) human oversight assessment
(f) predetermined changes description
(g) validation and testing procedures
(h) cybersecurity measures

3. Monitoring, functioning and control information:
- capabilities and limitations
- accuracy degrees for specific groups
- foreseeable unintended outcomes
- human oversight measures
- input data specifications

4. Performance metrics appropriateness

5. Risk management system description (per Article 9)

6. Lifecycle changes description

7. List of harmonised standards applied

8. EU declaration of conformity copy

9. Post-market monitoring system description`,
        summary: "Specifies detailed technical documentation requirements for high-risk AI system providers."
    },
    {
        number: 5,
        title: "EU Declaration of Conformity",
        shortTitle: "Declaration of Conformity Requirements",
        relatedArticle: "Article 47",
        content: `The EU declaration of conformity shall contain all of the following information:

1. AI system name and type and any additional unambiguous reference allowing identification and traceability

2. Name and address of the provider or their authorised representative

3. Statement that the declaration is issued under the sole responsibility of the provider

4. Statement that the AI system conforms with this Regulation and any other relevant Union law

5. Where the AI system processes personal data, statement of compliance with Regulations (EU) 2016/679 and (EU) 2018/1725 and Directive (EU) 2016/680

6. References to harmonised standards used or common specifications

7. Where applicable: name and identification number of the notified body, conformity assessment procedure description, and certificate identification

8. Place and date of issue, name and function of signatory, signature`,
        summary: "Specifies required elements for the written declaration of conformity for high-risk AI systems."
    },
    {
        number: 6,
        title: "Conformity Assessment Procedure Based on Internal Control",
        shortTitle: "Internal Control Procedure",
        relatedArticle: "Article 43",
        content: `1. The conformity assessment procedure based on internal control is based on points 2, 3 and 4.

2. The provider verifies that the established quality management system is in compliance with the requirements of Article 17.

3. The provider examines the information contained in the technical documentation to assess the compliance of the AI system with the relevant essential requirements set out in Chapter III, Section 2.

4. The provider also verifies that the design and development process of the AI system and its post-market monitoring as referred to in Article 72 is consistent with the technical documentation.`,
        summary: "Explains the internal control conformity assessment procedure for high-risk AI systems."
    },
    {
        number: 7,
        title: "Conformity Based on Quality Management System and Technical Documentation Assessment",
        shortTitle: "QMS and Technical Documentation Assessment",
        relatedArticle: "Article 43",
        content: `1. Introduction
Conformity based on assessment of the quality management system and technical documentation is based on points 2 to 5.

2. Overview
The quality management system for design, development and testing shall be examined in accordance with point 3 and subject to surveillance in point 5. Technical documentation shall be examined in accordance with point 4.

3. Quality management system
3.1. Application shall include:
(a) provider name and address
(b) list of AI systems covered
(c) technical documentation for each system
(d) quality management documentation per Article 17
(e) procedures for maintaining system adequacy
(f) declaration of no other application lodged

3.2. Assessment by notified body determining compliance with Article 17

3.3. Approved system shall be maintained

3.4. Changes must be reported to notified body

4. Control of technical documentation
4.1-4.7. Application, examination, access to data, further evidence requirements, conformity determination, certificate issuance, change assessment procedures

5. Surveillance of approved quality management system`,
        summary: "Outlines the process for assessing quality management system and technical documentation by notified bodies."
    },
    {
        number: 8,
        title: "Information for Registration of High-Risk AI Systems",
        shortTitle: "Registration Requirements",
        relatedArticle: "Article 49",
        content: `Section A – Information for providers per Article 49(1):
1. Provider name, address, contact details
2. Contact details of submitting person (if different)
3. Authorised representative details (if applicable)
4. AI system trade name and identification reference
5. Description of intended purpose, components, functions
6. Basic description of data used and operating logic
7. Status (on market, in service, recalled, etc.)
8. Certificate type, number, expiry date, notified body
9. Scanned copy of certificate
10. Member States where placed on market
11. EU declaration of conformity copy
12. Electronic instructions for use
13. URL for additional information (optional)

Section B – Information for providers per Article 49(2):
1-5. Same as above
6. Condition under Article 6(3) for not-high-risk determination
7. Summary of grounds for not-high-risk determination

Section C – Information for deployers per Article 49(3):
1-4. Deployer contact details
5. Link to system's EU database entry
6. Fundamental rights impact assessment summary`,
        summary: "Specifies information required when registering high-risk AI systems in the EU database."
    },
    {
        number: 9,
        title: "Information for Registration of Real World Testing",
        shortTitle: "Real World Testing Registration",
        relatedArticle: "Article 60",
        content: `The following information shall be provided for testing in real world conditions:

1. Union-wide unique single identification number of the testing

2. Name and contact details of the provider or prospective provider and deployers involved

3. Brief description of the AI system, its intended purpose, and identification information

4. Summary of the main characteristics of the testing plan

5. Information on any suspension or termination of the testing`,
        summary: "Specifies information required when registering high-risk AI systems for real-world testing."
    },
    {
        number: 10,
        title: "Union Legislative Acts on Large-Scale IT Systems",
        shortTitle: "Large-Scale IT Systems",
        relatedArticle: "Article 111",
        content: `Large-scale IT systems in the area of Freedom, Security and Justice:

1. Schengen Information System
(a) Regulation (EU) 2018/1860 of the European Parliament and of the Council of 28 November 2018 on the use of the Schengen Information System for the return of illegally staying third-country nationals (OJ L 312, 7.12.2018, p. 1).
(b) Regulation (EU) 2018/1861 of the European Parliament and of the Council of 28 November 2018 on the establishment, operation and use of the Schengen Information System (SIS) in the field of border checks, and amending the Convention implementing the Schengen Agreement, and amending and repealing Regulation (EC) No 1987/2006 (OJ L 312, 7.12.2018, p. 14).
(c) Regulation (EU) 2018/1862 of the European Parliament and of the Council of 28 November 2018 on the establishment, operation and use of the Schengen Information System (SIS) in the field of police cooperation and judicial cooperation in criminal matters, amending and repealing Council Decision 2007/533/JHA, and repealing Regulation (EC) No 1986/2006 of the European Parliament and of the Council and Commission Decision 2010/261/EU (OJ L 312, 7.12.2018, p. 56).

2. Visa Information System
(a) Regulation (EU) 2021/1133 of the European Parliament and of the Council of 7 July 2021 amending Regulations (EU) No 603/2013, (EU) 2016/794, (EU) 2018/1862, (EU) 2019/816 and (EU) 2019/818 as regards the establishment of the conditions for accessing other EU information systems for the purposes of the Visa Information System (OJ L 248, 13.7.2021, p. 1).
(b) Regulation (EU) 2021/1134 of the European Parliament and of the Council of 7 July 2021 amending Regulations (EC) No 767/2008, (EC) No 810/2009, (EU) 2016/399, (EU) 2017/2226, (EU) 2018/1240, (EU) 2018/1860, (EU) 2018/1861, (EU) 2019/817 and (EU) 2019/1896 of the European Parliament and of the Council and repealing Council Decisions 2004/512/EC and 2008/633/JHA, for the purpose of reforming the Visa Information System (OJ L 248, 13.7.2021, p. 11).

3. Eurodac
Regulation (EU) 2024/1358 of the European Parliament and of the Council of 14 May 2024 on the establishment of 'Eurodac' for the comparison of biometric data in order to effectively apply Regulations (EU) 2024/1315 and (EU) 2024/1350 of the European Parliament and of the Council and Council Directive 2001/55/EC and to identify illegally staying third-country nationals and stateless persons and on requests for the comparison with Eurodac data by Member States' law enforcement authorities and Europol for law enforcement purposes, amending Regulations (EU) 2018/1240 and (EU) 2019/818 of the European Parliament and of the Council and repealing Regulation (EU) No 603/2013 of the European Parliament and of the Council (OJ L, 2024/1358, 22.5.2024).

4. Entry/Exit System
Regulation (EU) 2017/2226 of the European Parliament and of the Council of 30 November 2017 establishing an Entry/Exit System (EES) to register entry and exit data and refusal of entry data of third-country nationals crossing the external borders of the Member States and determining the conditions for access to the EES for law enforcement purposes, and amending the Convention implementing the Schengen Agreement and Regulations (EC) No 767/2008 and (EU) No 1077/2011 (OJ L 327, 9.12.2017, p. 20).

5. European Travel Information and Authorisation System
(a) Regulation (EU) 2018/1240 of the European Parliament and of the Council of 12 September 2018 establishing a European Travel Information and Authorisation System (ETIAS) and amending Regulations (EU) No 1077/2011, (EU) No 515/2014, (EU) 2016/399, (EU) 2016/1624 and (EU) 2017/2226 (OJ L 236, 19.9.2018, p. 1).
(b) Regulation (EU) 2018/1241 of the European Parliament and of the Council of 12 September 2018 amending Regulation (EU) 2016/794 for the purpose of establishing a European Travel Information and Authorisation System (ETIAS) (OJ L 236, 19.9.2018, p. 72).

6. European Criminal Records Information System on third-country nationals and stateless persons
Regulation (EU) 2019/816 of the European Parliament and of the Council of 17 April 2019 establishing a centralised system for the identification of Member States holding conviction information on third-country nationals and stateless persons (ECRIS-TCN) to supplement the European Criminal Records Information System and amending Regulation (EU) 2018/1726 (OJ L 135, 22.5.2019, p. 1).

7. Interoperability
(a) Regulation (EU) 2019/817 of the European Parliament and of the Council of 20 May 2019 on establishing a framework for interoperability between EU information systems in the field of borders and visa and amending Regulations (EC) No 767/2008, (EU) 2016/399, (EU) 2017/2226, (EU) 2018/1240, (EU) 2018/1726 and (EU) 2018/1861 of the European Parliament and of the Council and Council Decisions 2004/512/EC and 2008/633/JHA (OJ L 135, 22.5.2019, p. 27).
(b) Regulation (EU) 2019/818 of the European Parliament and of the Council of 20 May 2019 on establishing a framework for interoperability between EU information systems in the field of police and judicial cooperation, asylum and migration and amending Regulations (EU) 2018/1726, (EU) 2018/1862 and (EU) 2019/816 (OJ L 135, 22.5.2019, p. 85).`,
        summary: "Lists large-scale IT systems that have special transitional rules under the AI Act (compliance required by 2030)."
    },
    {
        number: 11,
        title: "Technical Documentation for General-Purpose AI Models",
        shortTitle: "GPAI Model Documentation",
        relatedArticle: "Article 53(1)(a)",
        content: `Section 1 – Information for all providers of general-purpose AI models:

1. General description:
(a) intended tasks and AI systems it can integrate into
(b) acceptable use policies
(c) release date and distribution methods
(d) architecture and number of parameters
(e) input/output modality and format
(f) licence

2. Detailed description:
(a) technical means for integration (instructions, infrastructure, tools)
(b) design specifications, training methodologies, key design choices
(c) data information: type, provenance, curation methodologies, number of data points
(d) computational resources used for training
(e) known or estimated energy consumption

Section 2 – Additional information for providers of GPAI models with systemic risk:

1. Detailed description of evaluation strategies and results

2. Description of adversarial testing measures (red teaming, alignment, fine-tuning)

3. Description of system architecture`,
        summary: "Specifies technical documentation requirements for providers of general-purpose AI models."
    },
    {
        number: 12,
        title: "Transparency Information for Downstream Providers",
        shortTitle: "GPAI Downstream Documentation",
        relatedArticle: "Article 53(1)(b)",
        content: `Information to be provided to downstream providers integrating the model:

1. General description:
(a) intended tasks and AI systems it can integrate into
(b) acceptable use policies
(c) release date and distribution methods
(d) how the model interacts with other hardware/software
(e) relevant software versions
(f) architecture and number of parameters
(g) input/output modality and format
(h) licence

2. Description of model elements and development process:
(a) technical means required for integration
(b) input/output modality, format, and maximum size (e.g., context window)
(c) data used for training, testing, validation: type, provenance, curation methodologies`,
        summary: "Specifies information general-purpose AI model providers must give to downstream integrators."
    },
    {
        number: 13,
        title: "Criteria for Designation of GPAI Models with Systemic Risk",
        shortTitle: "Systemic Risk Criteria",
        relatedArticle: "Article 51",
        content: `For determining that a general-purpose AI model has capabilities or impact equivalent to Article 51(1)(a), the Commission shall consider:

(a) number of parameters of the model

(b) quality or size of the data set (e.g., measured through tokens)

(c) amount of computation used for training (floating point operations, estimated cost, time, energy consumption)

(d) input and output modalities (text to text, text to image, multi-modality) and state of the art thresholds

(e) benchmarks and evaluations of capabilities:
- number of tasks without additional training
- adaptability to learn new tasks
- level of autonomy and scalability
- tools accessible to it

(f) high impact on internal market (presumed if available to at least 10,000 registered business users in the Union)

(g) number of registered end-users`,
        summary: "Criteria the Commission uses to determine if a GPAI model has systemic risk."
    }
];

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================
export const getArticleUrl = (articleNumber) => `/euaiact/article/${articleNumber}`;
export const getRecitalUrl = (recitalNumber) => `/euaiact/recital/${recitalNumber}`;
export const getAnnexUrl = (annexNumber) => `/euaiact/annex/${annexNumber}`;
export const getChapterUrl = (chapterNumber) => `/euaiact/chapter/${chapterNumber}`;

export const getChapterForArticle = (articleNumber) => {
    return chapters.find(ch =>
        articleNumber >= ch.articleRange[0] && articleNumber <= ch.articleRange[1]
    );
};

// Get section for an article (returns { chapter, section } or null)
export const getSectionForArticle = (articleNumber) => {
    for (const chapter of chapters) {
        for (const section of chapter.sections || []) {
            if (articleNumber >= section.articleRange[0] &&
                articleNumber <= section.articleRange[1]) {
                return { chapter, section };
            }
        }
    }
    return null;
};

// Get section URL
export const getSectionUrl = (chapterRoman, sectionNumber) =>
    `/euaiact/section/${chapterRoman}-${sectionNumber}`;

export const getRelatedRecitals = (articleNumber) => {
    return articleRecitalMappings[articleNumber] || [];
};

export const getAnnexRelatedRecitals = (annexNumber) => {
    return annexRecitalMappings[annexNumber] || [];
};

// Parse cross-references in content (for hyperlink generation)
export const parseReferences = (text) => {
    const references = {
        articles: [],
        recitals: [],
        annexes: [],
        chapters: []
    };

    // Match Article references
    const articleMatches = text.matchAll(/Article\s+(\d+)/gi);
    for (const match of articleMatches) {
        references.articles.push(parseInt(match[1]));
    }

    // Match Annex references
    const annexMatches = text.matchAll(/Annex\s+(I{1,3}|IV|V|VI{0,3}|X{0,3}I{0,3}|\d+)/gi);
    for (const match of annexMatches) {
        const romanMap = { 'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7, 'VIII': 8, 'IX': 9, 'X': 10, 'XI': 11, 'XII': 12, 'XIII': 13 };
        const num = romanMap[match[1].toUpperCase()] || parseInt(match[1]);
        if (num) references.annexes.push(num);
    }

    // Match Recital references  
    const recitalMatches = text.matchAll(/Recital\s+(\d+)/gi);
    for (const match of recitalMatches) {
        references.recitals.push(parseInt(match[1]));
    }

    // Match Chapter references
    const chapterMatches = text.matchAll(/Chapter\s+(I{1,3}|IV|V|VI{0,3}|X{0,3}I{0,3})/gi);
    for (const match of chapterMatches) {
        references.chapters.push(match[1].toUpperCase());
    }

    return references;
};

export default {
    euAIActMetadata,
    chapters,
    annexes,
    articleRecitalMappings,
    annexRecitalMappings,
    getArticleUrl,
    getRecitalUrl,
    getAnnexUrl,
    getChapterUrl,
    getSectionUrl,
    getChapterForArticle,
    getSectionForArticle,
    getRelatedRecitals,
    getAnnexRelatedRecitals,
    parseReferences
};
