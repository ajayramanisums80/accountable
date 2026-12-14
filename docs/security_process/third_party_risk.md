# 14. Third-party and supplier risk

This activity checks the outside services and suppliers the system relies on before it depends on them. That includes SaaS tools, external APIs, cloud hosting, AI model providers, and contractors who write or run code. Dependency scanning (7) checks packages for known flaws. This activity asks a different question: can we trust this supplier with our data and our uptime, and what happens if they fail?

## At a glance

| | |
|---|---|
| **Main stage** | Design: assess suppliers before committing to them |
| **Also used in** | Plan (list the likely suppliers); Deploy (contracts and data processing agreements signed); Maintain (yearly review, offboarding) |
| **Owner** | [To be filled by the organization: role, usually the product owner with procurement] |
| **Approver** | [To be filled by the organization: role, usually the security team, plus privacy where personal data is shared] |
| **Deliverables** | `docs/security/third_party_risk.md` (supplier register and assessments), signed contracts and data processing agreements, offboarding records |
| **Referenced from** | architecture_hld.md (integrations), security_architecture_hld.md, privacy_impact_assessment.md (processors), security_verification.md and the project's AGENTS.md (agents don't add a new external service without approval) |

## Standards it draws on

| Source | What to take from it |
|---|---|
| ISO/IEC 27001:2022 Annex A 5.19 to 5.23 | Supplier relationships, security in supplier agreements, the ICT supply chain, monitoring suppliers, cloud services |
| NIST CSF 2.0, GV.SC | Cybersecurity supply chain risk management |
| NIST SP 800-161 Rev. 1 | Supply chain risk management practices |
| GDPR Article 28 | Requirements for processors handling personal data |
| SOC 2 Type II reports, ISO 27001 certificates, CSA STAR, CAIQ and SIG questionnaires | Evidence a supplier can give |
| NIST AI RMF, ISO/IEC 42001 | Extra questions for AI providers |
| Company supplier and procurement policy | [To be filled by the organization: reference and approved supplier list] |

## How to do it

1. **List them (Plan).** Record every outside service the design needs, including small ones like an email API or an error tracker. Also include open-source projects the system depends on heavily, where their health matters more than a scan shows. OpenSSF Scorecard helps judge those.
2. **Set the tier.** Use the data the supplier will see and how much the system depends on it:

   | Tier | Meaning | Evidence needed |
   |---|---|---|
   | 1, critical | Holds sensitive or personal data, or the system can't work without it | [To be filled by the organization: for example SOC 2 Type II or ISO 27001, a full questionnaire, contract review] |
   | 2, important | Limited data, or a fallback exists | [To be filled by the organization: for example a short questionnaire and certificates] |
   | 3, low | No data, easy to replace | [To be filled by the organization: for example a basic check] |

3. **Assess (Design)** with the questions in the template. Record the findings and any conditions.
4. **Contract (before Deploy).** Make sure the contract covers:
   - security duties and breach notification time;
   - audit rights;
   - where the data is stored, and the sub-processors;
   - data return and deletion at exit;
   - a data processing agreement if personal data is shared.

   [To be filled by the organization: standard clauses.]
5. **Approve.** The approver signs off. Suppliers that hold data appear in the PIA data map, and their connections appear in the security HLD.
6. **Monitor (Maintain).**
   - Review tier 1 suppliers every year, and the others every [To be filled by the organization: period].
   - Watch for breaches announced by suppliers.
7. **Offboard.** When a supplier is dropped:
   - revoke its keys and access;
   - get the data deleted and confirmed in writing;
   - remove the integration code and configuration.

## Template

~~~~markdown
# Third-party and supplier risk: [Project: name]

| Version | Date | Owner |
|---|---|---|
| [Version] | [Date] | [Owner] |

## 1. Supplier register
| ID | Supplier and service | Used for | Data shared (classification) | Tier | Assessed | Approved by | Contract and DPA | Next review | Status |
|---|---|---|---|---|---|---|---|---|---|
| SUP-001 | | | | | | [To be filled by the organization] | | | |

## 2. Assessment (one per supplier)
### SUP-[n] [Supplier]
| Question | Answer | Evidence |
|---|---|---|
| Certifications (SOC 2 Type II, ISO 27001, others) and their dates | | |
| Where is our data stored and processed? Which sub-processors? | | |
| Encryption in transit and at rest | | |
| How do we authenticate to them (keys, OAuth, SSO)? Can keys be scoped and rotated? | | |
| Breach notification time in the contract | | |
| Logging available to us | | |
| Uptime commitment and history | | |
| What happens to our data at exit? | | |
| Past breaches or incidents | | |
| Exit plan: how we would replace them | | |

Extra questions for AI model providers:
| Question | Answer |
|---|---|
| Is our data used for training? Can that be turned off by contract? | |
| How long are prompts and outputs kept, and where? | |
| Is there an enterprise or zero-retention option? | |
| What content filtering and abuse monitoring apply to our data? | |
| Which model versions are used, and how are changes announced? | |

Findings and conditions: [list]
Decision: [Approved / Approved with conditions / Rejected], [Date], [To be filled by the organization: approver]

## 3. Offboarding records
| Supplier | Date | Access revoked | Data deletion confirmed | Code removed |
|---|---|---|---|---|
~~~~

## Done when

- [ ] Every outside service in the design is in the register, with a tier.
- [ ] Every tier 1 and tier 2 supplier is assessed and approved before go-live.
- [ ] Contracts and data processing agreements are signed where needed.
- [ ] Suppliers holding personal data appear in the PIA.

## Keeping it current

- Add a supplier to the register before the first line of code that calls it.
- Review suppliers on their schedule.
- Re-assess a supplier after it announces a breach, changes its terms, or changes where it stores data.
