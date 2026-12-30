# FixTag — Product & validation notes

## One-line definition
FixTag is a cross-brand appliance record system. A durable QR sticker attached to an appliance opens a mobile-friendly digital record containing identity, purchase/warranty information and service history.

## The user problem
Appliance details are scattered across bills, emails, WhatsApp chats and paper files. When an appliance needs repair, owners may struggle to find the model/serial number, purchase proof, warranty details or previous repair notes.

## Proposed workflow
1. A unique QR sticker is attached to an appliance.
2. Scanning opens a FixTag URL.
3. An owner claims the sticker and creates an appliance record.
4. The owner adds appliance details and optional bill/nameplate photos.
5. The owner can grant scoped access to a technician or household member.
6. A technician can add a service entry through a limited, time-bound workflow.
7. The owner can review the appliance's lifecycle record.

## Roles (concept)
- Owner: manages appliance details, documents, access and ownership transfer.
- Technician: sees only the permitted information and can add service records.
- Landlord: manages appliances across properties and grants tenant access.
- Tenant/family member: sees only the information shared with them.

## Trust rules
- A QR code is an identifier, not an authorization mechanism.
- Scanning must not automatically grant edit access.
- Public pages must not expose bills, phone numbers, addresses or owner identity.
- Warranty status should be labelled by its source: owner-entered, document-supported, or verified by an authorized source. An uploaded bill does not prove warranty coverage.
- Technicians should not be able to rewrite appliance identity or original purchase details.
- Use unpredictable identifiers, hashed share tokens, revocation and audit history.
- Do not claim legal compliance based only on having a consent log; obtain a qualified privacy/legal review.

## Key assumptions to validate
1. Owners actually lose or struggle to find appliance information.
2. A QR sticker is convenient enough that people will scan and maintain records.
3. Technicians will add structured repair notes without excessive friction.
4. A customer or business will pay for the value delivered.
5. Sticker durability and QR readability are reliable in real appliance environments.

## Suggested first discovery round
- 10 households
- 5 local repair technicians
- 3 PG/hostel owners
- 2 appliance retailers

Ask about their current behavior before pitching FixTag:
- “Tell me about the last time an appliance needed repair.”
- “Where did you find its model number and purchase bill?”
- “What information did the technician ask you for?”
- “What was difficult or took extra time?”
- “Have you ever paid extra or delayed a repair because information was missing?”
- “Would you be willing to register one real appliance in a test? Why or why not?”

A compliment is weak evidence. A person registering a real appliance, using the record later, introducing a technician, or paying is stronger evidence.

## Honest current status
This is an early concept and clickable UI prototype. Customer discovery, a live backend, a technician pilot, production security and willingness-to-pay validation remain to be completed.
