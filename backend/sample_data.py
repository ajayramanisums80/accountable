"""The fixed lists the seed uses: organizations, people, deals and activity wording.

Websites and emails use the reserved .example domain, so no link points at a
real business. Days are counted back from (or ahead of) the day the seed runs.
"""

# (name, website, industry, notes)
ORGANIZATIONS = [
    ("Bluejay Software", "bluejaysoftware.example", "Software", "Growing fast. Moving offices in the spring."),
    ("Granite Peak Outfitters", "https://granitepeak.example", "Retail", "Twelve stores across the region."),
    ("Pinecrest Property Management", "pinecrestpm.example", "Real estate", None),
    (
        "Brightwater Dental Group",
        "https://brightwaterdental.example",
        "Healthcare",
        "Four practices, one more opening next year.",
    ),
    ("Saltmarsh Marine", "saltmarshmarine.example", "Marine", None),
    (
        "Lumen & Vale Architects",
        "lumenvale.example",
        "Architecture",
        "Small studio. Decisions are made by the partners.",
    ),
    (
        "Copperleaf Hotels",
        "https://copperleafhotels.example",
        "Hospitality",
        "Boutique hotels. Buying is done centrally.",
    ),
    ("Summit Ridge Schools", "summitridge.example", "Education", "Budget is set each spring for the next school year."),
    ("Fieldstone Construction", "fieldstonebuild.example", "Construction", None),
    (
        "Halden Manufacturing",
        "https://haldenmfg.example",
        "Manufacturing",
        "Runs three shifts. Plant visits by appointment.",
    ),
    ("Ravenna Health Clinics", "ravennahealth.example", "Healthcare", None),
    ("Orbital Coffee Roasters", "orbitalcoffee.example", "Food and drink", "Owner-run. Quick to decide."),
    (
        "Tidewater Credit Union",
        "https://tidewatercu.example",
        "Finance",
        "Security review needed for anything that touches members' data.",
    ),
    ("Meridian Freight", "meridianfreight.example", "Logistics", None),
    ("Kestrel Analytics", "kestrelanalytics.example", "Software", "Long-standing customer."),
]

# (name, job title, organization index, phone)
PEOPLE = [
    ("Grace Kim", "Head of Operations", 0, "(415) 555-0142"),
    ("Leo Martins", "IT Manager", 0, "(415) 555-0178"),
    ("Noah Fischer", "Chief Financial Officer", 0, None),
    ("Owen Fitzgerald", "Retail Director", 1, "(303) 555-0119"),
    ("Maya Patel", "Store Systems Lead", 1, "(303) 555-0164"),
    ("Lily Turner", "Buyer", 1, None),
    ("Jordan Lee", "Facilities Manager", 2, "(503) 555-0131"),
    ("Sofia Rossi", "Property Director", 2, "(503) 555-0187"),
    ("Arjun Mehta", "Maintenance Supervisor", 2, None),
    ("Elena Ortiz", "Practice Manager", 3, "(619) 555-0105"),
    ("Daniel Wu", "Clinical Director", 3, "(619) 555-0193"),
    ("Nina Sorensen", "Harbour Master", 4, "(207) 555-0126"),
    ("Marcus Bell", "Operations Lead", 4, "(207) 555-0158"),
    ("Hannah Brooks", "Studio Manager", 5, "(212) 555-0137"),
    ("Isaac Morgan", "Partner", 5, None),
    ("Aisha Karim", "Guest Technology Lead", 6, "(312) 555-0174"),
    ("James O'Neill", "General Manager", 6, "(312) 555-0110"),
    ("Chloe Dubois", "Procurement Manager", 6, None),
    ("Rachel Nguyen", "IT Director", 7, "(512) 555-0149"),
    ("Peter Novak", "Principal", 7, "(512) 555-0122"),
    ("Diego Alvarez", "Network Administrator", 7, None),
    ("Ben Hartley", "Project Manager", 8, "(602) 555-0181"),
    ("Olivia Grant", "Finance Director", 8, "(602) 555-0116"),
    ("Sara Lindqvist", "Site Administrator", 8, None),
    ("Tom Gallagher", "Plant Manager", 9, "(414) 555-0153"),
    ("Ana Lima", "Maintenance Lead", 9, None),
    ("Victor Hale", "Chief Operating Officer", 9, "(414) 555-0199"),
    ("Carlos Mendes", "Operations Director", 10, "(305) 555-0133"),
    ("Fatima Noor", "Head of Nursing", 10, "(305) 555-0167"),
    ("Laura Whitfield", "Owner", 11, "(206) 555-0108"),
    ("Kenji Sato", "Cafe Manager", 11, None),
    ("Sam Okafor", "VP Operations", 12, "(704) 555-0145"),
    ("Helen Price", "Branch Network Manager", 12, "(704) 555-0172"),
    ("Ryan Cole", "Information Security Officer", 12, None),
    ("David Chen", "Warehouse Director", 13, "(901) 555-0124"),
    ("Megan Walsh", "Logistics Analyst", 13, None),
    ("Omar Haddad", "Fleet Manager", 13, "(901) 555-0161"),
    ("Priya Raman", "Chief Technology Officer", 14, "(617) 555-0114"),
    ("Ethan Brooks", "Data Lead", 14, "(617) 555-0185"),
    ("Zoe Adams", "Office Manager", 14, None),
]

# Open deals: (name, contact name, value, final stage, close in days, created days ago).
# A negative close in days makes the deal late.
OPEN_DEALS = [
    ("Bluejay office fit-out", "Grace Kim", 27000, "new", 94, 12),
    ("Store POS rollout", "Owen Fitzgerald", 22000, "new", 79, 9),
    ("Smart locks pilot", "Jordan Lee", 18000, "new", 60, 15),
    ("Imaging upgrade", "Elena Ortiz", 12000, "new", 75, 6),
    ("Dockside Wi-Fi", "Nina Sorensen", 8500, "new", 68, 20),
    ("Plotter lease", "Hannah Brooks", 6500, "new", 47, 4),
    ("Guest Wi-Fi", "Aisha Karim", 31000, "qualified", 54, 33),
    ("Chromebook carts", "Rachel Nguyen", 28000, "qualified", 32, 41),
    ("Site tablets", "Ben Hartley", 24500, "qualified", 39, 26),
    ("Shop floor sensors", "Tom Gallagher", 22500, "qualified", 67, 30),
    ("Clinic scheduling", "Carlos Mendes", 19500, "qualified", -4, 58),
    ("Second site POS", "Laura Whitfield", 13000, "qualified", 45, 19),
    ("Branch kiosks", "Sam Okafor", 46000, "proposal", 26, 64),
    ("Warehouse sensors", "David Chen", 38500, "proposal", -9, 77),
    ("Access control", "Sofia Rossi", 33000, "proposal", 50, 52),
    ("Practice software", "Daniel Wu", 23000, "proposal", 8, 46),
    ("Rendering workstations", "Isaac Morgan", 21500, "proposal", 37, 38),
    ("Data platform licence", "Priya Raman", 52000, "negotiation", 17, 96),
    ("Keycard system", "James O'Neill", 36000, "negotiation", 29, 71),
    ("Annual service contract", "Victor Hale", 29500, "negotiation", -6, 88),
    ("Inventory scanners", "Maya Patel", 17500, "negotiation", 6, 62),
    ("Fleet tracking", "Marcus Bell", 13500, "negotiation", 23, 55),
]

# Won deals: (name, contact name, value, won days ago, days open before winning).
WON_DEALS = [
    ("POS refresh", "Laura Whitfield", 22600, 1, 48),
    ("Dashboards pilot", "Priya Raman", 38750, 23, 61),
    ("ATM monitoring", "Sam Okafor", 42100, 59, 75),
    ("Lobby displays", "Aisha Karim", 19200, 73, 40),
    ("Security cameras", "Megan Walsh", 44900, 120, 66),
    ("Classroom AV", "Peter Novak", 16400, 150, 52),
    ("Site office network", "Olivia Grant", 27500, 180, 45),
    ("Front desk tablets", "Elena Ortiz", 30300, 205, 58),
    ("Workshop scheduling software", "Tom Gallagher", 22500, 218, 70),
    ("Studio licences", "Hannah Brooks", 31200, 245, 36),
    ("Backup service", "Noah Fischer", 24000, 305, 44),
    ("Patient portal", "Fatima Noor", 18500, 330, 80),
]

# Lost deals: (name, contact name, value, lost days ago, days open before losing, stage lost from).
LOST_DEALS = [
    ("Telehealth carts", "Carlos Mendes", 38000, 40, 50, "proposal"),
    ("Phone system", "Grace Kim", 24500, 87, 64, "negotiation"),
    ("Classroom projectors", "Rachel Nguyen", 12000, 134, 30, "qualified"),
    ("Payroll add-on", "Ethan Brooks", 15000, 190, 21, "new"),
    ("Freight portal", "Omar Haddad", 33000, 262, 55, "proposal"),
    ("Room sensors", "Chloe Dubois", 24000, 290, 60, "negotiation"),
]

# Follow-ups that need to land in particular places on the dashboard:
# (deal or contact name, kind, description, logged days ago, follow-up in days, done)
# Dated so the dashboard shows 3 overdue and 4 in the next 7 days, as the chosen mockup does.
FOLLOW_UPS = [
    ("Warehouse sensors", "call", "Chase the signed order form", 12, -9, False),
    ("Annual service contract", "email", "Send revised pricing for a 3-year term", 9, -5, False),
    ("Aisha Karim", "call", "Call back about onboarding dates", 6, -3, False),
    ("Clinic scheduling", "note", "Ask whether the budget was signed off", 14, 5, False),
    ("Branch kiosks", "email", "Demo for the finance team", 5, 0, False),
    ("Ben Hartley", "call", "Intro call with the new IT lead", 3, 1, False),
    ("Data platform licence", "email", "Confirm the contract redlines", 2, 9, False),
    ("Grace Kim", "email", "Send the case study from a similar office move", 4, 3, False),
    ("Practice software", "call", "Walk through the migration plan", 1, 10, False),
    ("Keycard system", "note", "Check the install dates with their facilities team", 6, 15, False),
    ("Chromebook carts", "note", "Board meets to approve the budget", 8, 24, False),
    ("Guest Wi-Fi", "call", "Site survey at the downtown hotel", 3, 12, False),
    ("Inventory scanners", "email", "Send the pilot results", 10, -2, True),
    ("Fleet tracking", "call", "Follow up on the trial devices", 15, -7, True),
    ("Shop floor sensors", "email", "Share the sensor spec sheet", 18, -10, True),
    ("Helen Price", "call", "Introduce the branch rollout team", 20, -12, True),
    ("Rendering workstations", "email", "Confirm the GPU options", 9, -4, True),
]

NOTE_TEXTS = [
    "They want a phased rollout, starting with one site",
    "Budget holder is the finance director",
    "Prefers a three-year term with an annual review",
    "Mentioned a competitor quote that's 10% lower",
    "Needs sign-off from IT security before going ahead",
    "Happy with the pilot so far",
    "Wants everything installed before the busy season",
    "Asked about training for new staff",
    "Decision expected after their quarterly review",
    "Current supplier contract ends in the spring",
]

CALL_TEXTS = [
    "Walked through the pricing options",
    "Discovery call about their current setup",
    "Confirmed the number of sites and users",
    "Talked through the implementation timeline",
    "Answered questions about support hours",
    "Checked in after the demo",
    "Agreed next steps with the team",
    "Discussed payment terms",
    "Went over the contract changes",
    "Wants a site visit before signing",
]

EMAIL_TEXTS = [
    "Sent the proposal",
    "Sent the security questionnaire",
    "Shared two customer references",
    "Sent the updated quote",
    "Sent the onboarding checklist",
    "Sent proposal v2 with a phased rollout",
    "Shared the product brochure",
    "Sent a summary of the call",
    "Sent the draft contract",
    "Shared the case study",
]
