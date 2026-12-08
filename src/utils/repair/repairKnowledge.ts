import type { EquipmentType } from '@/types/repair.types';

export interface Reference {
    label: string;
    url: string;
    /** What this reference was checked to cover. Do not extend beyond this. */
    scope: string;
}

export interface RepairGuide {
    equipmentLabel: string;
    optionTitle: string;
    whySuitable: string;
    inspect: string[];
    actions: string[];
    toolsAndMaterials: string[];
    specialistTriggers: string[];
    postRepairMethods: string[];
    references: Reference[];
    iea: string;
}

/** Technical references. Each URL was located during development; scope says only what was confirmed. */
export const REFERENCES = {
    dimCompressor: {
        label: 'EPA Natural Gas STAR: Directed Inspection and Maintenance at Compressor Stations',
        url: 'https://19january2021snapshot.epa.gov/sites/static/files/2016-06/documents/ll_dimcompstat.pdf',
        scope: 'Programme to detect, measure, prioritize and repair equipment leaks. Archived EPA document.',
    },
    dimProcessing: {
        label: 'EPA Natural Gas STAR: Directed Inspection and Maintenance at Gas Processing Plants and Booster Stations',
        url: 'https://19january2021snapshot.epa.gov/sites/static/files/2016-06/documents/ll_dimgasproc.pdf',
        scope: 'Programme to detect, measure, prioritize and repair equipment leaks. Archived EPA document.',
    },
    dimComponents: {
        label: 'EPA Natural Gas STAR: DI&M presentation (leak share by component type)',
        url: 'https://www.epa.gov/sites/default/files/2017-08/documents/robinson_midland_2006.pdf',
        scope: 'Names valves, connectors, compressor seals and open-ended lines as major leak sources.',
    },
    vru: {
        label: 'EPA Natural Gas STAR: Installing Vapor Recovery Units to Reduce Methane Losses',
        url: 'https://www.epa.gov/sites/default/files/2017-07/documents/midland5_2008.pdf',
        scope: 'Vapor recovery units as a methane-loss reduction option.',
    },
    method21: {
        label: 'US EPA Method 21: Determination of Volatile Organic Compound Leaks',
        url: 'https://www.epa.gov/emc/method-21-volatile-organic-compound-leaks',
        scope: 'Locates and classifies leaks with a portable analyzer. It does not give a mass emission rate.',
    },
} satisfies Record<string, Reference>;

export const MANUFACTURER_NOTE =
    'Manufacturer instructions and your site procedures take precedence over the general steps below.';

export const COMMON_SAFETY: string[] = [
    'Only qualified, authorised personnel perform this work, under your site permit-to-work system.',
    'Check the atmosphere with a calibrated gas detector (flammable gas, and H2S where it may be present) before and during work.',
    'Remove ignition sources. Use hot-work permits and non-sparking or rated tools as your site rules require.',
    'Isolate, depressurise and verify zero energy using your site lock-out/tag-out procedure before opening any pressure-containing part.',
    'Wear the PPE your site requires. Plan the vented gas path so that venting is controlled and not released near people.',
    'Stop work and call a supervisor if conditions differ from the inspection findings.',
];

const GUIDES: Record<EquipmentType, RepairGuide> = {
    valve: {
        equipmentLabel: 'Valve',
        optionTitle: 'Repair or replace the leaking valve component',
        whySuitable:
            'Field inspection confirmed a leaking valve. The repair targets the leaking path: stem packing, bonnet or body joint, or seat. Valves are among the component types EPA Natural Gas STAR partners report as major leak sources.',
        inspect: [
            'Locate the leak path: stem/packing, bonnet or body gasket, flange joints, or gas passing through a closed seat to a vent or open-ended line.',
            'Record valve type, size, pressure class, service (gas, liquid, sour) and the manufacturer from the nameplate.',
            'Check for corrosion, cracks, damaged threads, a loose packing gland and worn or missing packing.',
            'Check whether an open-ended line or vent downstream needs a plug or cap.',
        ],
        actions: [
            'Stem or packing leak: where the manufacturer permits, adjust the packing gland within its stated limits. If the leak continues, replace the packing with the manufacturer-specified type.',
            'Bonnet or flange leak: isolate, depressurise, replace the gasket and re-tighten bolts to the specified torque in the specified sequence.',
            'Seat passing, cracked body or damaged stem: replace the valve or the internals with a like-for-like rated part.',
            'Open-ended line: fit a plug or cap rated for the service, where the site procedure allows.',
        ],
        toolsAndMaterials: [
            'Manufacturer-specified packing, gaskets or replacement valve',
            'Calibrated torque wrench',
            'Calibrated gas detector',
            'Leak detection tool for post-repair check (see Section 5)',
        ],
        specialistTriggers: [
            'The valve cannot be isolated or depressurised.',
            'The body is cracked or heavily corroded.',
            'Pressure class or service is unknown or the service is sour (H2S).',
            'The valve is a control valve, an emergency shutdown valve or a safety-critical valve.',
        ],
        postRepairMethods: [
            'Optical gas imaging (OGI) camera survey of the valve and connections.',
            'Portable analyzer screening following Method 21 at stem, bonnet and flange joints.',
            'Bubble-solution test on accessible joints, if your procedure allows it.',
        ],
        references: [REFERENCES.dimComponents, REFERENCES.dimProcessing, REFERENCES.method21],
        iea: 'Repairing leaking components is a leak detection and repair (LDAR) type measure.',
    },
    pipe_connection: {
        equipmentLabel: 'Pipe connection',
        optionTitle: 'Re-make or replace the leaking connection',
        whySuitable:
            'Field inspection confirmed a leaking pipe connection. Re-making the joint with a new gasket or seal, or replacing a damaged fitting, addresses the confirmed leak path. Connectors are among the component types EPA Natural Gas STAR partners report as major leak sources.',
        inspect: [
            'Identify the connection type: flanged, threaded, compression fitting or union.',
            'Check gasket condition, bolt condition and tightness, flange alignment and face damage.',
            'For threaded joints, check for cross-threading, damaged threads and unsuitable sealant.',
            'Check the pipe next to the joint for corrosion or wall loss.',
        ],
        actions: [
            'Flanged joint: isolate and depressurise, replace the gasket with the specified type, and tighten bolts to the specified torque in a cross-pattern sequence.',
            'Threaded or compression fitting: disassemble, inspect, and re-make with a sealant or ferrule rated for the service, or replace the fitting.',
            'Damaged flange face, thread or pipe: replace the affected section or fitting.',
        ],
        toolsAndMaterials: [
            'Replacement gasket, bolts or fitting matching the pipe specification',
            'Calibrated torque wrench',
            'Rated thread sealant where applicable',
            'Calibrated gas detector',
        ],
        specialistTriggers: [
            'Pipe wall loss, corrosion or cracking is found.',
            'A weld repair or cut-out is needed.',
            'Pressure rating or service is unknown, or the service is sour (H2S).',
            'The line cannot be isolated.',
        ],
        postRepairMethods: [
            'Optical gas imaging (OGI) camera survey of the joint.',
            'Portable analyzer screening following Method 21 around the joint interface.',
            'Bubble-solution test, if your procedure allows it.',
        ],
        references: [REFERENCES.dimComponents, REFERENCES.dimCompressor, REFERENCES.method21],
        iea: 'Repairing leaking components is a leak detection and repair (LDAR) type measure.',
    },
    compressor_seal: {
        equipmentLabel: 'Compressor seal',
        optionTitle: 'Inspect and replace the worn compressor seal or rod packing',
        whySuitable:
            'Field inspection confirmed a compressor seal leak. Replacing worn packing or seal components, after checking the rod or shaft surface, addresses the confirmed leak path. Compressor seals are among the sources EPA Natural Gas STAR partners report as major.',
        inspect: [
            'Identify the compressor type (reciprocating rod packing, or centrifugal wet or dry seal) and OEM.',
            'Measure or record the seal or packing vent flow, if a measurement point exists.',
            'Check rod or shaft wear, scoring and run-out against OEM limits.',
            'Review service hours since the last packing or seal change.',
        ],
        actions: [
            'Reciprocating compressor: replace the packing rings and related parts with the OEM specification, and check the rod condition and alignment.',
            'Centrifugal compressor: have the OEM or a qualified seal technician assess the seal and replace worn seal components.',
            'Replacing wet seals with dry seals is a capital project that needs engineering review.',
        ],
        toolsAndMaterials: [
            'OEM packing or seal kit',
            'OEM service manual and torque values',
            'Measuring tools for rod or shaft condition',
            'Calibrated gas detector',
        ],
        specialistTriggers: [
            'Rod or shaft wear or damage is beyond OEM limits.',
            'The unit cannot be shut down, isolated and depressurised.',
            'Any centrifugal compressor seal work.',
            'A seal-type conversion is being considered.',
        ],
        postRepairMethods: [
            'Measure packing or seal vent flow with the same method used before repair.',
            'OGI camera survey of the seal area and vent.',
            'Portable analyzer screening following Method 21 around the seal housing.',
        ],
        references: [REFERENCES.dimCompressor, REFERENCES.dimComponents, REFERENCES.method21],
        iea: 'Look up compressor-related options for your segment and country in the IEA Methane Abatement Model.',
    },
    tank: {
        equipmentLabel: 'Tank',
        optionTitle: 'Repair the tank leak source, then assess vapor recovery with a specialist',
        whySuitable:
            'Field inspection confirmed a tank as the leaking equipment. Tank emissions can come from a failed hatch seal or vent component, or from flash gas that is vented by design. These need different fixes, so the leak path must be confirmed before choosing one.',
        inspect: [
            'Identify the leak path: thief hatch or gauge hatch, pressure-vacuum or relief vent, fittings, or normal vent flow.',
            'Check hatch gaskets and seats, hatch latching, and vent or relief valve condition.',
            'Record whether the tank is vented to atmosphere, routed to a flare or combustor, or to a vapor recovery unit.',
            'Record liquid throughput and any recent changes, if known.',
        ],
        actions: [
            'Failed hatch or gasket: replace the gasket or seat and confirm the hatch closes and latches fully.',
            'Failed vent or relief device: replace or repair it with a like-for-like rated part.',
            'Emissions that are flash gas from normal venting: refer to engineering for vapor routing or vapor recovery evaluation. This is not a field repair.',
        ],
        toolsAndMaterials: [
            'Replacement gasket, seat or vent component to specification',
            'Fall protection and tank-top access equipment',
            'Calibrated gas detector with H2S capability',
        ],
        specialistTriggers: [
            'Work on the tank roof or inside the tank (fall, vapor and confined-space hazards).',
            'Suspected structural damage, corrosion or roof damage.',
            'Emissions look like flash gas or normal venting.',
            'Installing a vapor recovery unit, flare or combustor.',
        ],
        postRepairMethods: [
            'OGI camera survey of hatches, vents and fittings.',
            'Portable analyzer screening following Method 21 at hatches and fittings.',
            'For vent emissions: a quantified vent-flow measurement by a qualified team.',
        ],
        references: [REFERENCES.vru, REFERENCES.dimProcessing, REFERENCES.method21],
        iea: 'Look up tank and vapor-related options for your segment and country in the IEA Methane Abatement Model.',
    },
    other: {
        equipmentLabel: 'Other equipment',
        optionTitle: 'Specialist assessment needed',
        whySuitable:
            'The confirmed equipment is not one of the types this screen has repair guidance for. Do not apply generic steps. Have an engineer or the equipment manufacturer assess the leak and define the repair.',
        inspect: [
            'Record the equipment type, manufacturer, model and service.',
            'Record the exact leak location and the leak path, with photos.',
            'Record the operating pressure and any H2S content.',
        ],
        actions: [
            'Refer to site engineering or the manufacturer for a repair procedure.',
            'Return to this screen with the confirmed repair option to record the post-repair check.',
        ],
        toolsAndMaterials: ['Determined by the specialist assessment'],
        specialistTriggers: ['All work on this equipment type needs specialist assessment.'],
        postRepairMethods: [
            'OGI camera survey of the repaired equipment.',
            'Portable analyzer screening following Method 21 at the repaired location.',
            'Quantified measurement using the same method as the pre-repair measurement, if available.',
        ],
        references: [REFERENCES.method21],
        iea: 'Check the IEA Methane Abatement Model for the matching industry segment and technology.',
    },
};

export const EQUIPMENT_OPTIONS: { value: EquipmentType; label: string }[] = [
    { value: 'valve', label: 'Valve' },
    { value: 'pipe_connection', label: 'Pipe connection' },
    { value: 'compressor_seal', label: 'Compressor seal' },
    { value: 'tank', label: 'Tank' },
    { value: 'other', label: 'Other equipment' },
];

export const getRepairGuide = (equipment: EquipmentType): RepairGuide => GUIDES[equipment];

export interface IeaFinding {
    statement: string;
    source: string;
    url: string;
}

/**
 * Statements read from IEA pages. They are paraphrased and context only.
 * The IEA pages could not be fetched directly from this app environment (HTTP 403), so no
 * figures from the Methane Abatement Model data files are reproduced. Add model-derived
 * costs only after downloading the model and checking them.
 */
export const IEA_FINDINGS: IeaFinding[] = [
    {
        statement:
            'The Methane Abatement Model estimates oil and gas methane abatement potential and abatement cost by country, segment and reduction technology.',
        source: 'IEA Methane Abatement Model',
        url: 'https://www.iea.org/data-and-statistics/data-product/methane-abatement-model',
    },
    {
        statement:
            'Most oil and gas abatement measures available today would be cost-effective at a carbon price of about USD 20 per tonne of CO2-equivalent.',
        source: 'IEA Global Methane Tracker 2026, Strategies to speed action',
        url: 'https://www.iea.org/reports/global-methane-tracker-2026/strategies-to-speed-action',
    },
    {
        statement:
            'Methane Tracker gives country-level context on methane emissions and abatement opportunities. It does not diagnose individual leaks.',
        source: 'IEA Methane Tracker',
        url: 'https://www.iea.org/data-and-statistics/data-tools/methane-tracker',
    },
];

export const IEA_SOURCES = [
    {
        label: 'IEA Methane Abatement Model',
        url: 'https://www.iea.org/data-and-statistics/data-product/methane-abatement-model',
    },
    {
        label: 'IEA Methane Tracker',
        url: 'https://www.iea.org/data-and-statistics/data-tools/methane-tracker',
    },
    {
        label: 'IEA Global Methane Tracker 2026',
        url: 'https://www.iea.org/reports/global-methane-tracker-2026',
    },
];
