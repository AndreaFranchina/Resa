window.KPI_CONFIG = {
  "thresholds": {
    "min": 92.01,
    "target95": 95
  },
  "causaliOrder": [
    "SPEDIZIONE NON IN CONSEGNA",
    "SPEDIZIONE NON CONSEGNATA",
    "ASSENTE AL PRIMO PASSAGGIO",
    "CHIUSO PER TURNO",
    "CHIUSO PER FERIE",
    "LOCALITA' SERVITA IN 48 ORE",
    "LOCALITA' SERVITA IN 72 ORE",
    "CHIUSURA ESERCIZIO",
    "FERMO DEPOSITO NON RITIRATO",
    "ASSENTE AL SECONDO PASSAGGIO",
    "CONSEGNA CONCORDATA",
    "IMPORTO NON DISPONIBILE 1' PASSAGGIO",
    "RIFIUTATO",
    "RICHIESTO FERMO DEPOSITO",
    "IMPORTO NON DISPONIBILE 2' PASSAGGIO",
    "SCONOSCIUTO/INDIRIZZO ERRATO",
    "SCON./MANCATO CONTATTO TEL.",
    "TRASFERITO/CONSEGNA AD ALTRO INDIRIZZO",
    "CESSATA ATTIVITA'",
    "DOCUMENT RETURN MANCANTE",
    "PROBLEMI IN DISTRIBUZIONE"
  ],
  "causaliWhitelist": [
    {
      "std": "ASSENTE AL SECONDO PASSAGGIO",
      "match": "ASSENTE\\s*AL\\s*II\\s*PASSAGGIO|ASSENTE\\s*AL\\s*2\\s*PASSAGGIO|ASSENTE\\s*AL\\s*SECONDO\\s*PASSAGGIO"
    },
    {
      "std": "ASSENTE AL PRIMO PASSAGGIO",
      "match": "ASSENTE\\s*AL\\s*(?:I|1)\\s*PASSAGGIO|ASSENTE\\s*AL\\s*PRIMO\\s*PASSAGGIO"
    },
    {
      "std": "CHIUSO PER TURNO",
      "match": "CHIUSO\\s*(PER\\s*)?TURNO"
    },
    {
      "std": "CHIUSO PER FERIE",
      "match": "CHIUSO\\s*(PER\\s*)?FERIE"
    },
    {
      "std": "LOCALITA' SERVITA IN 72 ORE",
      "match": "LOCALIT[AE]?['\\u2019]?\\s*SERVITA\\s*(IN\\s*)?72\\s*(ORE|H)",
      "weight": 0.25
    },
    {
      "std": "LOCALITA' SERVITA IN 48 ORE",
      "match": "LOCALIT[AE]?['\\u2019]?\\s*SERVITA\\s*(IN\\s*)?48\\s*(ORE|H)",
      "weight": 0.25
    },
    {
      "std": "CHIUSURA ESERCIZIO",
      "match": "CHIUSURA\\s*ESERCIZIO"
    },
    {
      "std": "FERMO DEPOSITO NON RITIRATO",
      "match": "FERMO\\s*DEPOSITO\\s*NON\\s*RITIRATO"
    },
    {
      "std": "CONSEGNA CONCORDATA",
      "match": "CONSEGNA\\s*CONCORDATA"
    },
    {
      "std": "IMPORTO NON DISPONIBILE 1' PASSAGGIO",
      "match": "IMPORTO\\s*NON\\s*DISP[\\.]?\\s*1[°']?\\s*PASSAGGIO"
    },
    {
      "std": "RIFIUTATO",
      "match": "RIFIUTATO\\s*\\(\\d+\\)|^RIFIUTATO$"
    },
    {
      "std": "RICHIESTO FERMO DEPOSITO",
      "match": "RICHIESTO\\s*FERMO\\s*DEPOSITO"
    },
    {
      "std": "SPEDIZIONE NON CONSEGNATA",
      "match": "SPEDIZIONE\\s*NON\\s*CONSEGNATA"
    },
    {
      "std": "IMPORTO NON DISPONIBILE 2' PASSAGGIO",
      "match": "IMPORTO\\s*NON\\s*DISP[\\.]?\\s*2[°']?\\s*PASSAGGIO"
    },
    {
      "std": "SPEDIZIONE NON IN CONSEGNA",
      "match": "SPEDIZIONE\\s*NON\\s*IN\\s*CONSEGNA"
    },
    {
      "std": "SCONOSCIUTO/INDIRIZZO ERRATO",
      "match": "SCONOSCIUTO\\s*\\/\\s*INDIRIZZO\\s*ERRATO|SCON\\.?\\s*\\/\\s*INDIRIZZO\\s*ERRATO|INDIRIZZO\\s*ERRATO"
    },
    {
      "std": "SCON./MANCATO CONTATTO TEL.",
      "match": "SCONOSCIUTO\\s*\\/\\s*MANCATO\\s*CONTATTO|SCON\\.?\\s*\\/\\s*MANCATO\\s*CONTATTO\\s*TEL\\.?|MANCATO\\s*CONTATTO\\s*TELEFONICO"
    },
    {
      "std": "TRASFERITO/CONSEGNA AD ALTRO INDIRIZZO",
      "match": "TRASFERITO\\s*\\/\\s*CONSEGNA\\s*AD\\s*ALTRO\\s*INDIRIZZO|CONSEGNA\\s*AD\\s*ALTRO\\s*INDIRIZZO"
    },
    {
      "std": "CESSATA ATTIVITA'",
      "match": "CESSATA\\s*ATTIVITA['\\u2019]?"
    },
    {
      "std": "DOCUMENT RETURN MANCANTE",
      "match": "DOCUMENT\\s+RETURN\\s+MANCANTE"
    },
    {
      "std": "PROBLEMI IN DISTRIBUZIONE",
      "match": "PROBLEMI\\s+IN\\s+DISTRIBUZIONE"
    }
  ],
  "causaliBlacklist": "MANCA\\s*COLLO\\s+I+\\s+AVVISO|IN\\s+ATTESA\\s+DI\\s+ISTRUZIONI|RESO\\s+MITTENTE|CONSEGNA\\s+PRENOTATA|CONFERMA\\s+MANCANZA|COLLO\\s+SCONDIZIONATO|\\bDISGUIDO\\b|INOLTRO\\s+ALTRA\\s+SEDE|DISTRUTTA\\s+COME\\s+DA|TRASFERITO\\s*\\/\\s*CONSEGNA\\s+ALTRO\\s+IN\\.?|AFFIDATA\\s+A\\s+CORRISPONDENTE|EXCHANGE\\s+NON\\s+EFFETTUABILE|INGOMBRO\\s+FUORI\\s+STANDARD|INVERSIONE\\s+COLLO|MANCA\\s+PRENOTAZIONE|MERCE\\s+FURTATA|\\bPIN\\s+ERRATO\\b|RITARDO\\s+LINEA",
  "causaliOmit": "DISPONIBILE\\s*PRESSO|RICHIESTO\\s*RITIRO\\s*PRESSO|CONSEGNA\\s*PRESSO\\s*SHOP|PRESSO\\s*GLS\\s*SHOP",
  "defaultCausali": [
    { "label": "ASSENTE AL PRIMO PASSAGGIO", "value": 0 },
    { "label": "CHIUSO PER TURNO", "value": 0 },
    { "label": "CHIUSO PER FERIE", "value": 0 },
    { "label": "LOCALITA' SERVITA IN 48 ORE", "value": 0 },
    { "label": "LOCALITA' SERVITA IN 72 ORE", "value": 0 },
    { "label": "CHIUSURA ESERCIZIO", "value": 0 },
    { "label": "FERMO DEPOSITO NON RITIRATO", "value": 0 },
    { "label": "ASSENTE AL SECONDO PASSAGGIO", "value": 0 },
    { "label": "CONSEGNA CONCORDATA", "value": 0 },
    { "label": "IMPORTO NON DISPONIBILE 1' PASSAGGIO", "value": 0 },
    { "label": "RIFIUTATO", "value": 0 },
    { "label": "RICHIESTO FERMO DEPOSITO", "value": 0 },
    { "label": "SPEDIZIONE NON CONSEGNATA", "value": 0 },
    { "label": "IMPORTO NON DISPONIBILE 2' PASSAGGIO", "value": 0 },
    { "label": "SPEDIZIONE NON IN CONSEGNA", "value": 0 },
    { "label": "SCONOSCIUTO/INDIRIZZO ERRATO", "value": 0 },
    { "label": "SCON./MANCATO CONTATTO TEL.", "value": 0 },
    { "label": "TRASFERITO/CONSEGNA AD ALTRO INDIRIZZO", "value": 0 },
    { "label": "CESSATA ATTIVITA'", "value": 0 },
    { "label": "DOCUMENT RETURN MANCANTE", "value": 0 },
    { "label": "PROBLEMI IN DISTRIBUZIONE", "value": 0 }
  ]
};
