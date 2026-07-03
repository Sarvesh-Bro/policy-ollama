POLICY_TYPES = ["privacy", "terms", "cookie", "gdpr", "ccpa", "eula", "custom"]

TEMPLATE_SECTIONS = {
    "privacy": [
        "introduction",
        "data_collection",
        "data_usage",
        "cookies",
        "third_party_sharing",
        "user_rights",
        "data_security",
        "data_retention",
        "contact"
    ],
    "terms": [
        "introduction",
        "acceptance",
        "usage_rules",
        "intellectual_property",
        "disclaimers",
        "liabilities",
        "termination",
        "governing_law",
        "contact"
    ],
    "cookie": [
        "introduction",
        "what_are_cookies",
        "types_of_cookies",
        "cookie_usage",
        "third_party_cookies",
        "managing_cookies",
        "contact"
    ],
    "gdpr": [
        "introduction",
        "data_controller",
        "lawful_basis",
        "data_collection",
        "data_subject_rights",
        "data_transfers",
        "retention_periods",
        "supervisory_authority",
        "contact"
    ],
    "ccpa": [
        "introduction",
        "personal_information",
        "rights_california_residents",
        "data_collection_disclosure",
        "opt_out",
        "non_discrimination",
        "contact"
    ],
    "eula": [
        "introduction",
        "license_grant",
        "restrictions",
        "ownership",
        "disclaimer",
        "limitation_of_liability",
        "termination",
        "governing_law",
        "contact"
    ]
}

SECTION_LABELS = {
    "introduction": "Introduction",
    "data_collection": "Data Collection",
    "data_usage": "Data Usage",
    "cookies": "Cookies",
    "third_party_sharing": "Third-Party Sharing",
    "user_rights": "User Rights",
    "data_security": "Data Security",
    "data_retention": "Data Retention",
    "contact": "Contact Information",
    "acceptance": "Acceptance of Terms",
    "usage_rules": "Usage Rules",
    "intellectual_property": "Intellectual Property",
    "disclaimers": "Disclaimers",
    "liabilities": "Limitation of Liability",
    "termination": "Termination",
    "governing_law": "Governing Law",
    "what_are_cookies": "What Are Cookies",
    "types_of_cookies": "Types of Cookies",
    "cookie_usage": "Cookie Usage",
    "third_party_cookies": "Third-Party Cookies",
    "managing_cookies": "Managing Cookies",
    "data_controller": "Data Controller",
    "lawful_basis": "Lawful Basis for Processing",
    "data_subject_rights": "Data Subject Rights",
    "data_transfers": "International Data Transfers",
    "retention_periods": "Retention Periods",
    "supervisory_authority": "Supervisory Authority",
    "personal_information": "Personal Information Categories",
    "rights_california_residents": "Rights of California Residents",
    "data_collection_disclosure": "Data Collection Disclosure",
    "opt_out": "Right to Opt-Out",
    "non_discrimination": "Non-Discrimination",
    "license_grant": "License Grant",
    "restrictions": "Restrictions",
    "ownership": "Ownership",
    "disclaimer": "Disclaimer of Warranties",
    "limitation_of_liability": "Limitation of Liability",
}

COMPLIANCE_FLAGS = {
    "gdpr": ["eu", "europe", "european union", "germany", "france", "uk"],
    "ccpa": ["california", "ca", "us", "usa", "united states"],
    "dpdp": ["india", "in"],
    "pipeda": ["canada", "ca"],
}
