// The clients Apel Registrars already lists on its website, for the one-time
// "Import existing clients" button. The ids are the old page names (clients/<id>.html),
// so old links keep working. Logos are served from the website until you upload new ones.
const LOGO_BASE = 'https://registrars.apel.com.ng/img/clients/'

const rows = [
  ["adas", "Adas Programme Limited", "adas.png"],
  ["aiico", "Aiico Balanced Fund", "aiico.png"],
  ["anino", "Anino International Plc", "anino.png"],
  ["arbico", "Arbico Plc", "arbico.png"],
  ["caliphate", "Caliphate Sukuk SPV Limited", "caliphate.png"],
  ["chapelhill", "Chapelhill Money Market Fund", "chapelhill.png"],
  ["cititrust", "Cititrust Financial Services Plc", "Cititrust.jpeg"],
  ["eunisell", "Eunisell Interlinked Technologies Plc", "eunisell.png"],
  ["intbrew", "International Breweries Plc", "intbrew.png"],
  ["jewel", "Jewel Sukuk SPV Limited", ""],
  ["jilnas", "Jilnas Nigeria Limited", "jilnas.png"],
  ["kano", "KSIP Funding SPV Limited 1", "kano.jpg"],
  ["lasaco", "Lasaco Assurance Plc", "lasaco.png"],
  ["lcfe", "Lagos Commodities And Futures Exchange", "Lagos-commodities.jpeg"],
  ["mahfas", "Mahfas Investment Limited", "MAHFAS.png"],
  ["maitama", "Maitama Amusement Park", "maitama.png"],
  ["manz", "Manz SPV Limited", ""],
  ["mbenefit", "Mutual Benefits Assurance Plc", "Mutual-benefit.png"],
  ["metal-sec", "Metal Security Products Limited", ""],
  ["modern-shelter", "Modern Shelter System And Services Bond", "Modern-Shelter.png"],
  ["mti", "Mass Telecom Innovation Plc", "mti.png"],
  ["mutual-trust", "Mutual Trust Microfinance Bank Limited", "MUTUAL-Trust.png"],
  ["ncr", "NCR Nigerian Plc", "ncr.png"],
  ["nem", "NEM Insurance Plc", "NEM.png"],
  ["nig-re", "Nigeria Reinsurance Corporations", "NIG-REINSURANCE.png"],
  ["ogc", "OGC Foods And Beverages Limited", "ogc.jpg"],
  ["paramount", "Paramount Equity Fund", "paramount.jpeg"],
  ["pharmadeko", "Pharmadeko Plc", "pharmadeko.png"],
  ["redstar", "Redstar Express Plc", "redstar.png"],
  ["sacho", "Skyway Aviation Handling Company Plc", "sacho.png"],
  ["taj", "Taj Sukuk SPV Limited", "tajbank.png"],
  ["vital", "Vital Products Plc", "vital.png"],
]

export const CLIENT_SEEDS = rows.map(([id, name, logo]) => ({
  id,
  name,
  logo: logo ? LOGO_BASE + logo : '',
  sector: '',
  about: '',
}))
