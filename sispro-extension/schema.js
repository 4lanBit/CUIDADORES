/**
 * Esquema oficial del formulario Registro de Cuidadores (extraido de index.html)
 * y utilidades de normalizacion, alias, separacion multi-opcion y mapeo de registros.
 */
(function (global) {
  'use strict';

  var RAW = {"defaultUrl": "https://script.google.com/macros/s/AKfycbzVu-JC6d0PGcQUBbmhMLkiY6W15ue0EJBQrJG24r3nHJbp607yd4TbGputUDxpQ6ZS/exec", "c": [{"k": "c0", "t": "Nombre completo de la persona con discapacidad", "tipo": "texto", "col": "Nombre completo de la persona con discapacidad", "ob": true, "sec": 0, "n": -1}, {"k": "c1", "t": "Tipo de documento de identidad de la persona con discapacidad", "tipo": "select_unico", "op": ["Cédula de ciudadanía", "Tarjeta de identidad", "Registro civil", "Cédula de extranjería", "Pasaporte", "Permiso por Protección Temporal (PPT)", "Permiso especial de permanencia (PEP)", "Otro"], "col": "Tipo de documento de identidad de la persona con discapacidad", "ob": true, "sec": 0, "n": -2}, {"k": "c2", "t": "Numero de identificación de la persona con discapacidad", "tipo": "texto", "col": "Numero de identificación de la persona con discapacidad", "ob": true, "sec": 0, "n": -3}, {"k": "c3", "t": "Nombre completo de la persona cuidadora", "tipo": "texto", "col": "Nombre completo de la persona cuidadora", "ob": true, "sec": 0, "n": -4}, {"k": "c4", "t": "Tipo de documento de identidad de la persona cuidadora", "tipo": "select_unico", "op": ["Cédula de ciudadanía", "Tarjeta de identidad", "Registro civil", "Cédula de extranjería", "Pasaporte", "Permiso por Protección Temporal (PPT)", "Permiso especial de permanencia (PEP)", "Otro"], "col": "Tipo de documento de identidad de la persona cuidadora", "ob": true, "sec": 0, "n": -5}, {"k": "c5", "t": "Numero de Identificación de la persona cuidadora", "tipo": "texto", "col": "Numero de Identificación de la persona cuidadora", "ob": true, "sec": 0, "n": -6}, {"k": "c6", "t": "¿Desde qué fecha realiza las actividades de cuidado?", "tipo": "fecha", "col": "Desde que fecha realizas las actividades de cuidado?", "ob": true, "sec": 0, "n": -7}], "q": [{"k": "q6", "n": 6, "t": "6. ¿Cuál es su sexo?", "tipo": "select_unico", "ob": true, "op": ["Hombre", "Mujer", "Indeterminado o Intersexual"], "col": "6. ¿Cuál es su sexo?", "sec": 1}, {"k": "q7", "n": 7, "t": "7. ¿Cuál es su estado civil ?", "tipo": "select_unico", "ob": true, "op": ["Casado", "Divorciado", "Soltero", "Unión Marital de Hecho", "Viudo"], "col": "7. ¿Cuál es su estado civil ?", "sec": 1}, {"k": "q8", "n": 8, "t": "8. ¿Cuál es su país de nacimiento?", "tipo": "select_unico", "ob": true, "op": ["AFGANISTÁN", "ALBANIA", "ANTÁRTIDA", "ARGELIA", "SAMOA AMERICANA", "ANDORRA", "ANGOLA", "ANTIGUA Y BARBUDA", "AZERBAIYÁN", "ARGENTINA", "AUSTRALIA", "AUSTRIA", "BAHAMAS", "BARÉIN", "BANGLADÉS", "ARMENIA", "BARBADOS", "BÉLGICA", "BERMUDA", "BUTÁN", "BOLIVIA", "BOSNIA-HERZEGOVINA", "BOTSUANA", "ISLA BOUVET", "BRAZIL", "BELICE", "TERRITORIO BRITÁNICO DEL OCÉANO ÍNDICO", "ISLAS SOLOMON", "ISLAS VÍRGENES BRITÁNICAS", "BRUNÉI", "BULGARIA", "MYANMAR (FORMER BURMA)", "BURUNDI", "BIELORRUSIA", "CAMBOYA", "CAMERÚN", "CANADÁ", "CABO VERDE", "ISLAS CAIMÁN", "REPÚBLICA CENTROAFRICANA", "SRI LANKA", "CHAD", "CHILE", "CHINA", "TAIWAN", "ISLA DE NAVIDAD", "ISLAS COCOS", "COLOMBIA", "COMORAS", "MAYOTTE", "CONGO", "REPÚBLICA DEMOCRÁTICA DEL CONGO", "ISLAS COOK", "COSTA RICA", "CROACIA", "CUBA", "CHIPRE", "REPÚBLICA CHECA", "BENIN", "DINAMARCA", "DOMINICA", "REPÚBLICA DOMINICANA", "ECUADOR", "EL SALVADOR", "GUINEA ECUATORIAL", "ETIOPIA", "ERITREA", "ESTONIA", "ISLAS FEROE", "ISLAS MALVINAS", "ISLAS GEORGIAS DEL SUR Y SANDWICH DEL SUR", "FIYI", "FINLANDIA", "ALAND", "FRANCIA", "GUAYANA FRANCESA", "POLINESIA FRANCESA", "TIERRAS AUSTRALES Y ANTÁRTICAS FRANCESAS", "YIBUTI", "GABON", "GEORGIA", "GAMBIA", "PALESTINA", "ALEMANIA", "GHANA", "GIBRALTAR", "KIRIBATI", "GRECIA", "GROENLANDIA", "GRANADA", "GUADALUOE", "GUAM", "GUATEMALA", "GUINEA", "GUYANA", "HAITI", "ISLA HEARD Y MCDONALD", "SANTA SEDE", "HONDURAS", "HONG KONG", "HUNGRÍA", "ISLANDIA", "INDIA", "INDONESIA", "IRÁN", "IRAQ", "IRLANDA", "ISRAEL", "ITALIA", "COSTA DE MARFIL", "JAMAICA", "JAPÓN", "KAZAJISTÁN", "JORDANIA", "KENYA", "COREA DEL NORTE", "COREA DEL SUR", "KUWAIT", "KIRGUISTÁN", "LAOS", "LÍBANO", "LESOTO", "LETONIA", "LIBERIA", "LIBIA", "LIECHTENSTEIN", "LITUANIA", "LUXEMBURGO", "MACAO", "MADAGASCAR", "MALAUI", "MALASIA", "MALDIVAS", "MALI", "MALTA", "MARTINICA", "MAURITANIA", "MAURICIO", "MÉXICO", "MÓNACO", "MONGOLIA", "MOLDAVIA", "MONTENEGRO", "MONTSERRAT", "MARRUECOS", "MOZAMBIQUE", "OMÁN", "NAMIBIA", "NAURU", "NEPAL", "PAÍSES BAJOS", "CURAZAO", "ARUBA", "SAN MARTÍN (parte holandesa)", "BONAIRE, SAN EUSTAQUIO Y SABA", "NUEVA CALEDONIA", "VANUATU", "NUEVA ZELANDA", "NICARAGUA", "NIGER", "NIGERIA", "NIUE", "ISLA NORFOLK", "NORUEGA", "ISLAS MARIANAS DEL NORTE", "ISLAS ULTRAMARINAS MENORES DE ESTADOS UNIDOS", "MICRONESIA", "ISLAS MARSHALL", "PALAOS", "PAQUISTAN", "PANAMÁ", "PAPUA NUEVA GUINEA", "PARAGUAY", "PERÚ", "FILIPINAS", "PITCAIRN", "POLONIA", "PORTUGAL", "GUINEA-BISÁU", "TIMOR ORIENTAL", "PUERTO RICO", "CATAR", "REUNION", "RUMANIA", "RUSIA", "RUANDA", "SAN BARTOLOMÉ", "SANTA HELENA, ASCENSIÓN Y TRISTÁN DE ACUÑA", "SAN CRISTÓBAL Y NIEVES", "ANGUILA", "SANTA LUCIA", "SAN MARTÍN (parte francesa)", "SAN PEDRO Y MIQUELON", "SAN VICENTE Y LAS GRANADINAS", "SAN MARINO", "SANTO TOME Y PRINCIPE", "ARABIA SAUDITA", "SENEGAL", "SERBIA", "SEYCHELLES", "SIERRA LEONA", "SINGAPUR", "ESLOVAQUIA", "VIETNAM", "ESLOVENIA", "SOMALIA", "SUDÁFRICA", "ZIMBABUE", "ESPAÑA", "SUDÁN DEL SUR", "SUDÁN", "SAHARA OCCIDENTAL", "SURINAM", "SVALBARD Y JAN MAYEN", "SUAZILANDIA", "SUECIA", "SUIZA", "SIRIA", "TAYIKISTÁN", "TAILANDIA", "TOGO", "TOKELAU", "TONGA", "TRINIDAD Y TOBAGO", "EMIRATOS ÁRABES UNIDOS", "TÚNEZ", "TURQUÍA", "TURKMENISTAN", "ISLAS TURCAS Y CAICOS", "TUVALU", "UGANDA", "UCRANIA", "MACEDONIA", "EGIPTO", "REINO UNIDO", "GUERNSEY", "JERSEY", "ISLA DE MAN", "TANZANIA", "ESTADOS UNIDOS", "ISLAS VÍRGENES DE LOS ESTADOS UNIDOS", "BURKINA FASO", "URUGUAY", "UZBEKISTAN", "VENEZUELA", "WALLIS Y FUTUNA", "SAMOA", "YEMEN", "ZAMBIA"], "col": "8. ¿Cuál es su país de nacimiento?", "sec": 1}, {"k": "q9", "n": 9, "t": "9. ¿Cuál es su nacionalidad?", "tipo": "select_unico", "ob": true, "op": ["AFGANISTÁN", "ALBANIA", "ANTÁRTIDA", "ARGELIA", "SAMOA AMERICANA", "ANDORRA", "ANGOLA", "ANTIGUA Y BARBUDA", "AZERBAIYÁN", "ARGENTINA", "AUSTRALIA", "AUSTRIA", "BAHAMAS", "BARÉIN", "BANGLADÉS", "ARMENIA", "BARBADOS", "BÉLGICA", "BERMUDA", "BUTÁN", "BOLIVIA", "BOSNIA-HERZEGOVINA", "BOTSUANA", "ISLA BOUVET", "BRAZIL", "BELICE", "TERRITORIO BRITÁNICO DEL OCÉANO ÍNDICO", "ISLAS SOLOMON", "ISLAS VÍRGENES BRITÁNICAS", "BRUNÉI", "BULGARIA", "MYANMAR (FORMER BURMA)", "BURUNDI", "BIELORRUSIA", "CAMBOYA", "CAMERÚN", "CANADÁ", "CABO VERDE", "ISLAS CAIMÁN", "REPÚBLICA CENTROAFRICANA", "SRI LANKA", "CHAD", "CHILE", "CHINA", "TAIWAN", "ISLA DE NAVIDAD", "ISLAS COCOS", "COLOMBIA", "COMORAS", "MAYOTTE", "CONGO", "REPÚBLICA DEMOCRÁTICA DEL CONGO", "ISLAS COOK", "COSTA RICA", "CROACIA", "CUBA", "CHIPRE", "REPÚBLICA CHECA", "BENIN", "DINAMARCA", "DOMINICA", "REPÚBLICA DOMINICANA", "ECUADOR", "EL SALVADOR", "GUINEA ECUATORIAL", "ETIOPIA", "ERITREA", "ESTONIA", "ISLAS FEROE", "ISLAS MALVINAS", "ISLAS GEORGIAS DEL SUR Y SANDWICH DEL SUR", "FIYI", "FINLANDIA", "ALAND", "FRANCIA", "GUAYANA FRANCESA", "POLINESIA FRANCESA", "TIERRAS AUSTRALES Y ANTÁRTICAS FRANCESAS", "YIBUTI", "GABON", "GEORGIA", "GAMBIA", "PALESTINA", "ALEMANIA", "GHANA", "GIBRALTAR", "KIRIBATI", "GRECIA", "GROENLANDIA", "GRANADA", "GUADALUOE", "GUAM", "GUATEMALA", "GUINEA", "GUYANA", "HAITI", "ISLA HEARD Y MCDONALD", "SANTA SEDE", "HONDURAS", "HONG KONG", "HUNGRÍA", "ISLANDIA", "INDIA", "INDONESIA", "IRÁN", "IRAQ", "IRLANDA", "ISRAEL", "ITALIA", "COSTA DE MARFIL", "JAMAICA", "JAPÓN", "KAZAJISTÁN", "JORDANIA", "KENYA", "COREA DEL NORTE", "COREA DEL SUR", "KUWAIT", "KIRGUISTÁN", "LAOS", "LÍBANO", "LESOTO", "LETONIA", "LIBERIA", "LIBIA", "LIECHTENSTEIN", "LITUANIA", "LUXEMBURGO", "MACAO", "MADAGASCAR", "MALAUI", "MALASIA", "MALDIVAS", "MALI", "MALTA", "MARTINICA", "MAURITANIA", "MAURICIO", "MÉXICO", "MÓNACO", "MONGOLIA", "MOLDAVIA", "MONTENEGRO", "MONTSERRAT", "MARRUECOS", "MOZAMBIQUE", "OMÁN", "NAMIBIA", "NAURU", "NEPAL", "PAÍSES BAJOS", "CURAZAO", "ARUBA", "SAN MARTÍN (parte holandesa)", "BONAIRE, SAN EUSTAQUIO Y SABA", "NUEVA CALEDONIA", "VANUATU", "NUEVA ZELANDA", "NICARAGUA", "NIGER", "NIGERIA", "NIUE", "ISLA NORFOLK", "NORUEGA", "ISLAS MARIANAS DEL NORTE", "ISLAS ULTRAMARINAS MENORES DE ESTADOS UNIDOS", "MICRONESIA", "ISLAS MARSHALL", "PALAOS", "PAQUISTAN", "PANAMÁ", "PAPUA NUEVA GUINEA", "PARAGUAY", "PERÚ", "FILIPINAS", "PITCAIRN", "POLONIA", "PORTUGAL", "GUINEA-BISÁU", "TIMOR ORIENTAL", "PUERTO RICO", "CATAR", "REUNION", "RUMANIA", "RUSIA", "RUANDA", "SAN BARTOLOMÉ", "SANTA HELENA, ASCENSIÓN Y TRISTÁN DE ACUÑA", "SAN CRISTÓBAL Y NIEVES", "ANGUILA", "SANTA LUCIA", "SAN MARTÍN (parte francesa)", "SAN PEDRO Y MIQUELON", "SAN VICENTE Y LAS GRANADINAS", "SAN MARINO", "SANTO TOME Y PRINCIPE", "ARABIA SAUDITA", "SENEGAL", "SERBIA", "SEYCHELLES", "SIERRA LEONA", "SINGAPUR", "ESLOVAQUIA", "VIETNAM", "ESLOVENIA", "SOMALIA", "SUDÁFRICA", "ZIMBABUE", "ESPAÑA", "SUDÁN DEL SUR", "SUDÁN", "SAHARA OCCIDENTAL", "SURINAM", "SVALBARD Y JAN MAYEN", "SUAZILANDIA", "SUECIA", "SUIZA", "SIRIA", "TAYIKISTÁN", "TAILANDIA", "TOGO", "TOKELAU", "TONGA", "TRINIDAD Y TOBAGO", "EMIRATOS ÁRABES UNIDOS", "TÚNEZ", "TURQUÍA", "TURKMENISTAN", "ISLAS TURCAS Y CAICOS", "TUVALU", "UGANDA", "UCRANIA", "MACEDONIA", "EGIPTO", "REINO UNIDO", "GUERNSEY", "JERSEY", "ISLA DE MAN", "TANZANIA", "ESTADOS UNIDOS", "ISLAS VÍRGENES DE LOS ESTADOS UNIDOS", "BURKINA FASO", "URUGUAY", "UZBEKISTAN", "VENEZUELA", "WALLIS Y FUTUNA", "SAMOA", "YEMEN", "ZAMBIA"], "col": "Cual es su nacionalidad?", "sec": 1}, {"k": "q10", "n": 10, "t": "10. De acuerdo con su Identidad de género, ¿Cómo se identifica usted?", "tipo": "select_unico", "ob": true, "op": ["Masculino", "Femenino", "Transgénero", "Otro", "Cisgénero", "No responde", "No aplica (menores de 14 años)"], "col": "10. De acuerdo con su Identidad de género, ¿Cómo se identifica usted?", "sec": 2}, {"k": "q11", "n": 11, "t": "11. De acuerdo con su orientación sexual. ¿Cómo se identifica usted?", "tipo": "select_unico", "ob": true, "op": ["Heterosexual", "Homosexual", "Bisexual", "Asexual", "Pansexual", "No responde", "No aplica (menores de 14 años)"], "col": "11. De acuerdo con su orientación sexual. ¿Cómo se identifica usted?", "sec": 2}, {"k": "q12", "n": 12, "t": "12. De acuerdo con sus costumbres y tradiciones. ¿Cómo se identifica usted?", "tipo": "select_unico", "ob": true, "op": ["Indígena", "Rrom - Gitana", "Raizal", "Palenquera", "Negra", "Afrocolombiana", "Ninguno", "No responde"], "col": "12.De acuerdo con sus costumbres y tradiciones. ¿Cómo se identifica usted?", "sec": 2}, {"k": "q13", "n": 13, "t": "13. ¿Cuál es su departamento de su residencia?", "tipo": "select_unico", "ob": true, "op": ["ANTIOQUIA", "ATLÁNTICO", "BOGOTÁ, D.C.", "BOLÍVAR", "BOYACÁ", "CALDAS", "CAQUETÁ", "CAUCA", "CESAR", "CÓRDOBA", "CUNDINAMARCA", "CHOCÓ", "HUILA", "LA GUAJIRA", "MAGDALENA", "META", "NARIÑO", "NORTE DE SANTANDER", "QUINDIO", "RISARALDA", "SANTANDER", "SUCRE", "TOLIMA", "VALLE DEL CAUCA", "ARAUCA", "CASANARE", "PUTUMAYO", "ARCHIPIÉLAGO DE SAN ANDRÉS, PROVIDENCIA Y SANTA CATALINA", "AMAZONAS", "GUAINÍA", "GUAVIARE", "VAUPÉS", "VICHADA"], "col": "13. ¿Cuál es su departamento de su residencia?\n", "sec": 3}, {"k": "q14", "n": 14, "t": "14. ¿Cuál es su municipio de su residencia?", "tipo": "select_unico", "ob": true, "op": ["ABEJORRAL", "ABRIAQUÍ", "ALEJANDRÍA", "AMAGÁ", "AMALFI", "ANDES", "ANGELÓPOLIS", "ANGOSTURA", "ANORÍ", "ANZÁ", "APARTADÓ", "ARBOLETES", "ARGELIA", "ARMENIA", "BARBOSA", "BELLO", "BELMIRA", "BETANIA", "BETULIA", "BRICEÑO", "BURITICÁ", "CÁCERES", "CAICEDO", "CALDAS", "CAMPAMENTO", "CAÑASGORDAS", "CARACOLÍ", "CARAMANTA", "CAREPA", "CAROLINA", "CAUCASIA", "CHIGORODÓ", "CISNEROS", "CIUDAD BOLÍVAR", "COCORNÁ", "CONCEPCIÓN", "CONCORDIA", "COPACABANA", "DABEIBA", "DONMATÍAS", "EBÉJICO", "EL BAGRE", "EL CARMEN DE VIBORAL", "EL SANTUARIO", "ENTRERRÍOS", "ENVIGADO", "FREDONIA", "FRONTINO", "GIRALDO", "GIRARDOTA", "GÓMEZ PLATA", "GRANADA", "GUADALUPE", "GUARNE", "GUATAPÉ", "HELICONIA", "HISPANIA", "ITAGÜÍ", "ITUANGO", "JARDÍN", "JERICÓ", "LA CEJA", "LA ESTRELLA", "LA PINTADA", "LA UNIÓN", "LIBORINA", "MACEO", "MARINILLA", "MEDELLÍN", "MONTEBELLO", "MURINDÓ", "MUTATÁ", "NARIÑO", "NECHÍ", "NECOCLÍ", "OLAYA", "PEÑOL", "PEQUE", "PUEBLORRICO", "PUERTO BERRÍO", "PUERTO NARE", "PUERTO TRIUNFO", "REMEDIOS", "RETIRO", "RIONEGRO", "SABANALARGA", "SABANETA", "SALGAR", "SAN ANDRÉS DE CUERQUÍA", "SAN CARLOS", "SAN FRANCISCO", "SAN JERÓNIMO", "SAN JOSÉ DE LA MONTAÑA", "SAN JUAN DE URABÁ", "SAN LUIS", "SAN PEDRO DE LOS MILAGROS", "SAN PEDRO DE URABÁ", "SAN RAFAEL", "SAN ROQUE", "SAN VICENTE FERRER", "SANTA BÁRBARA", "SANTA FÉ DE ANTIOQUIA", "SANTA ROSA DE OSOS", "SANTO DOMINGO", "SEGOVIA", "SONSÓN", "SOPETRÁN", "TÁMESIS", "TARAZÁ", "TARSO", "TITIRIBÍ", "TOLEDO", "TURBO", "URAMITA", "URRAO", "VALDIVIA", "VALPARAÍSO", "VEGACHÍ", "VENECIA", "VIGÍA DEL FUERTE", "YALÍ", "YARUMAL", "YOLOMBÓ", "YONDÓ", "ZARAGOZA"], "col": "14. ¿Cuál es su municipio de su residencia?", "sec": 3}, {"k": "q15", "n": 15, "t": "15. ¿Cuál es la zona de su residencia?", "tipo": "select_unico", "ob": true, "op": ["Cabecera municipal", "Centro poblado", "Rural disperso"], "col": "15. ¿Cuál es la zona de su residencia?", "sec": 3}, {"k": "q16", "n": 16, "t": "16. ¿Cuál es la dirección de su residencia?", "tipo": "texto", "ob": true, "op": [], "col": "16. ¿Cuál es la dirección de su residencia?", "sec": 3}, {"k": "q17", "n": 17, "t": "17. ¿Cuál es el nombre de la localidad, barrio, vereda, caserío, comuna, corregimiento, inspección, de su residencia?", "tipo": "texto", "ob": true, "op": [], "col": "17. ¿Cuál es el nombre de la localidad, barrio, vereda, caserío, comuna, corregimiento, inspección, de su residencia?", "sec": 3}, {"k": "q18", "n": 18, "t": "18. ¿Cuál es el estrato del lugar de su residencia?", "tipo": "select_unico", "ob": true, "op": ["Estrato 1", "Estrato 2", "Estrato 3", "Estrato 4", "Estrato 5", "Estrato 6"], "col": "18. ¿Cuál es el estrato del lugar de su residencia?", "sec": 3}, {"k": "q19", "n": 19, "t": "19. ¿Cuál es el número de su contacto telefónico?", "tipo": "texto", "ob": true, "op": [], "col": "19. ¿Cuál es el número de su contacto telefónico?", "sec": 3}, {"k": "q20", "n": 20, "t": "20. ¿Cuál es su correo electrónico?", "tipo": "texto", "ob": true, "op": [], "col": "20. ¿Cuál es su correo electrónico?", "sec": 3}, {"k": "q21", "n": 21, "t": "21. ¿Cuál fue el último nivel educativo que completó?", "tipo": "select_unico", "ob": true, "op": ["Ninguno", "Educación inicial", "Preescolar", "Básica primaria", "Básica secundaria", "Media", "Formación para el trabajo", "Educación superior pregrado", "Educación superior posgrado"], "col": "21. ¿Cuál fue el último nivel educativo que completó?", "sec": 4}, {"k": "q22", "n": 22, "t": "22. ¿Sabe usted leer?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "22. ¿Sabe usted leer?", "sec": 4}, {"k": "q23", "n": 23, "t": "23. ¿Sabe usted escribir?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "23. ¿Sabe usted escribir?", "sec": 4}, {"k": "q24", "n": 24, "t": "24. ¿Actualmente asiste usted a alguna institución educativa?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "24. ¿Actualmente asiste usted a alguna institución educativa?", "sec": 4}, {"k": "q25", "n": 25, "t": "25. ¿Le han realizado la encuesta Sistema identificación de Potenciales Beneficiarios del Programa Sociales - SISBEN?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "25. ¿Le han realizado la encuesta Sistema identificación de Potenciales Beneficiarios del Programa Sociales - SISBEN?", "sec": 5}, {"k": "q26", "n": 26, "t": "26. ¿En cuál grupo y subgrupo se encuentra clasificado su hogar bajo metodología Sisbén IV?", "tipo": "select_unico", "ob": true, "op": ["Pobreza extrema", "Pobreza moderada", "Vulnerabilidad", "No vulnerabilidad"], "col": "26. ¿En cuál grupo y subgrupo se encuentra clasificado su hogar bajo metodología Sisbén IV?", "sec": 5}, {"k": "q27", "n": 27, "t": "27. ¿Cuántas personas conforman su hogar, incluyéndose usted?", "tipo": "numero", "ob": true, "op": [], "col": "27. ¿Cuántas personas conforman su hogar, incluyéndose usted?", "sec": 5}, {"k": "q28", "n": 28, "t": "28. ¿Es usted el jefe del hogar?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "28. ¿Es usted el jefe del hogar?", "sec": 5}, {"k": "q29", "n": 29, "t": "29. ¿Cuál es el parentesco que usted presenta en su hogar?", "tipo": "select_unico", "ob": true, "op": ["Padre o Madre", "Hijo (a)", "Abuelo(a)", "Hermano (a)", "Esposo(a) / o compañero(a)", "Otros familiares", "No existe parentesco"], "col": "29. ¿Cuál es el parentesco que usted presenta en su hogar? (EN CASO DE NO SER EL JEFE DEL HOGAR)", "sec": 5}, {"k": "q30", "n": 30, "t": "30. ¿Es usted víctima del conflicto armado interno?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "30. ¿Es usted víctima del conflicto armado interno?", "sec": 6}, {"k": "q31", "n": 31, "t": "31. ¿Se autorreconoce usted como una persona con discapacidad?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "31. ¿Se autorreconoce usted como una persona con discapacidad?", "sec": 6}, {"k": "q35", "n": 35, "t": "35. ¿Ha asisitido usted a servicios de salud en el último año?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "35. ¿Ha asisitido usted a servicios de salud en el último año? (12 MESES)", "sec": 7}, {"k": "q37", "n": 37, "t": "37. ¿Cuáles son las causas por las que usted no ha asistido a servicios de salud en el último año?", "tipo": "checkbox", "ob": true, "op": ["Demoras en la asignación de citas médicas de apoyo diagnóstico y entrega de medicamentos.", "No cuenta con tiempo para asistir a controles médicos", "No cuenta con recursos económicos para el desplazamiento", "El lugar donde lo atiende queda lejos de su domicilio", "No se puede desplazar por dificultades de salud", "Otra"], "col": "37. ¿Cuáles son las causas por las que usted no ha asistido a servicios de salud en el último año?", "sec": 7}, {"k": "q38", "n": 38, "t": "38. ¿Ha recibido formación, capacitación o entrenamiento para ejercer actividades de cuidado o asistencia personal?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "38. ¿Ha recibido formación, capacitación o entrenamiento para ejercer actividades de cuidado o asistencia personal?", "sec": 8}, {"k": "q39", "n": 39, "t": "39. ¿En qué actividades de cuidado o asistencia personal ha recibido formación , capacitación o entrenamiento?", "tipo": "checkbox", "ob": true, "op": ["Apoyo en actividades para el vestuario de la persona que requiere cuidado o apoyo.", "Apoyo en actividades para la alimentación de la persona que requiere cuidado o apoyo.", "Apoyo en actividades para la movilidad funcional de la persona que requiere cuidado o apoyo.", "Apoyo en actividades para el cuidado de las ayudas técnicas personales, cualificación / uso de ayudas técnicas para de la persona que requiere cuidado o apoyo.", "Apoyo en actividades para la higiene personal, del inodoro y aseo. Baño / ducha para de la persona que requiere cuidado o apoyo.", "Apoyo en actividades para la higiene y limpieza de los espacios que habita la persona que requiere cuidado o apoyo", "Actividades de respiro para cuidadores ¿Cómo disminuir el trabajo de cuidado que realiza la persona cuidadora?", "Consideraciones especiales en el cuidado de personas mayores con discapacidad (aspectos éticos en el cuidado a la persona mayor, autonomía y dignidad)", "Consideraciones especiales en el cuidado de las personas con discapacidad (aspectos éticos en el cuidado a la persona con discapacidad, autonomía y dignidad)", "Prevención de caídas, cuidados de la piel, adherencia al tratamiento, importancia de la actividad física en el persona mayor con discapacidad, salud oral.", "Servicios de cuidados paliativos básicos.", "Suministro de medicamentos", "Principios básicos de evaluación y manejo del dolor.", "Principios básicos de evaluación y manejo de otros síntomas físicos comunes (disnea, náuseas, falta de apetito y trastornos del estado de ánimo).", "Apoyo psicosocial y espiritual dentro de la práctica de los cuidados.", "Técnicas de primeros auxilios", "Uso tiempo libre", "Ninguno de las anteriores", "Otros"], "col": "39. ¿En qué actividades de cuidado o asistencia personal ha recibido formación , capacitación o entrenamiento?", "sec": 8}, {"k": "q40", "n": 40, "t": "40. ¿Es usted o su hogar beneficiarios de programas o proyectos sociales?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "40. ¿Es usted o su hogar beneficiarios de programas o proyectos sociales?", "sec": 9}, {"k": "q41", "n": 41, "t": "41. ¿En cuál de los programas o proyecto sociales es usted o su hogar beneficiario ?", "tipo": "checkbox", "ob": true, "op": ["Renta ciudadana", "Colombia mayor", "Compensación de IVA", "Plan de alimentación escolar", "Renta joven", "Devolución del IVA", "Otro"], "col": "41. ¿En cuál de los programas o proyecto sociales es usted o su hogar beneficiario ?", "sec": 9}, {"k": "q42", "n": 42, "t": "42. ¿Cuál es la forma de tenencia de vivienda de su hogar ?", "tipo": "select_unico", "ob": true, "op": ["En arriendo o subarriendo", "Propia, la están pagando", "Propia, totalmente pagada", "Con permiso del propietario", "Posesión sin título, ocupante de hecho"], "col": "42. ¿Cuál es la forma de tenencia de vivienda de su hogar ?", "sec": 10}, {"k": "q43", "n": 43, "t": "43. ¿En qué tipo de vivienda usted reside?", "tipo": "select_unico", "ob": true, "op": ["Casa", "Apartamento", "Cuarto", "Vivienda tradicional indígena", "Pagadiario", "Calle como lugar de habitación", "Otro tipo de vivienda"], "col": "43. ¿En qué tipo de vivienda usted reside?", "sec": 10}, {"k": "q44", "n": 44, "t": "44. ¿Cuáles servicios públicos tiene su vivienda?", "tipo": "checkbox", "ob": true, "op": ["Energía eléctrica", "Alcantarillado", "Gas natural domiciliario", "Recolección de basuras", "Acueducto", "Internet", "Ninguno"], "col": "44. ¿Cuáles servicios públicos tiene su vivienda?", "sec": 10}, {"k": "q45", "n": 45, "t": "45. ¿Cúal es su parentesco con la persona que requiere cuidado o asistencia personal?", "tipo": "select_unico", "ob": true, "op": ["Padre o Madre", "Hijo (a)", "Abuelo(a)", "Hermano (a)", "Esposo(a) / o compañero(a)", "Otros familiares", "No existe parentesco"], "col": "45. ¿Cúal es su parentesco con la persona que requiere cuidado o asistencia personal?", "sec": 11}, {"k": "q46", "n": 46, "t": "46. Si usted no tiene ningún parentesco: ¿Cuál es su relación con la persona que cuida?", "tipo": "select_unico", "ob": true, "op": ["Amigo (a)", "Vecino (a)", "Personal contratado para labores de cuidado o asistencia personal", "Otro"], "col": "46. Si usted no tiene ningún parentesco: ¿Cuál es su relación con la persona que cuida?", "sec": 11}, {"k": "q48", "n": 48, "t": "48. ¿Qué tipo de cuidado o asistencia personal requiere la persona con discapacidad ?", "tipo": "checkbox", "ob": true, "op": ["Apoyo en actividades para el vestuario", "Apoyo en actividades para la alimentación que incluye la compra y adquisición de los alimentos", "Apoyo en actividades para la movilidad funcional (incluye movilidad en transporte público)", "Apoyo en actividades para el cuidado de las ayudas técnicas personales, entrenamiento / uso de ayudas técnicas", "Apoyo en actividades para la higiene personal y aseo; baño / ducha.", "Apoyo en actividades para el mantenimiento e higiene de los espacios que habita la persona con discapacidad", "Apoyo en actividades de estudio.", "Apoyo en actividades de trabajo.", "Apoyo en actividades financieras o bancarias", "Prevención de caídas y cuidados de la piel", "Apoyo en la adherencia al tratamiento médico y farmacológico", "Acompañamiento a la asistencia de citas médicas, odontológicas y terapéuticas", "Apoyo psicosocial y espiritual dentro de la práctica de los cuidados.", "Uso del tiempo libre", "Apoyo en trámites de salud: gestión de citas médicas y terapéuticas, autorización de órdenes médicas, reclamar o comprar medicamentos.", "Apoyo en el cuidado de la salud sexual y reproductiva.", "Apoyo en actividades para la comunicación", "Otra"], "col": "48. ¿Qué tipo de cuidado o asistencia personal requiere la persona con discapacidad ?", "sec": 11}, {"k": "q49", "n": 49, "t": "49. ¿Cuántas horas diarias dedica al cuidado o asistencia de la persona con discapacidad ?", "tipo": "select_unico", "ob": true, "op": ["Entre 1 y 2 horas", "Entre 2 y 4 horas", "Entre 4 y 6 horas", "Más de 6 horas"], "col": "49. ¿Cuántas horas diarias dedica al cuidado o asistencia de la persona con discapacidad ?", "sec": 11}, {"k": "q50", "n": 50, "t": "50. ¿Cuánto tiempo lleva desempeñando la tarea de cuidado o asistencia personal de la persona con discapacidad?", "tipo": "select_unico", "ob": true, "op": ["Menos de 1 año", "Entre 1 y 2 años", "Entre 2 y 3 años", "Entre 3 y 4 años", "Entre 5 y 10 años", "Más de 10 años"], "col": "50. ¿Cuánto tiempo lleva desempeñando la tarea de cuidado o asistencia personal de la persona con discapacidad?", "sec": 11}, {"k": "q51", "n": 51, "t": "51. ¿Comparte su labor de cuidado o asistencia personal con otra persona?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "51. ¿Comparte su labor de cuidado o asistencia personal con otra persona?", "sec": 11}, {"k": "q52", "n": 52, "t": "52. ¿Cuál es el número de personas con las que comparte la labor de cuidado o asistencia personal de la persona con discapacidad?", "tipo": "select_unico", "ob": true, "op": ["Una", "Dos", "Tres", "Más de tres"], "col": "52. ¿Cuál es el número de personas con las que comparte la labor de cuidado o asistencia personal de la persona con discapacidad?", "sec": 11}, {"k": "q53", "n": 53, "t": "53. ¿Cuál es el lugar donde realiza las labores o actividades de cuidado o asistencia personal?", "tipo": "checkbox", "ob": true, "op": ["En su hogar", "En el hogar de la persona que cuida o asiste", "En la institución de estudio de la persona que cuida o asiste", "En el lugar de trabajo de la persona que cuida o asiste", "En una institución pública", "En una institución privada", "Otra"], "col": "53. ¿Cuál es el lugar donde realiza las labores o actividades de cuidado o asistencia personal?", "sec": 11}, {"k": "q54", "n": 54, "t": "54. ¿Presenta barreras en el lugar donde realiza las labores o actividades de cuidado o asistencia personal?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "54. ¿Presenta barreras en el lugar donde realiza las labores o actividades de cuidado o asistencia personal?", "sec": 11}, {"k": "q55", "n": 55, "t": "55. ¿Qué barreras presenta el lugar donde usted realiza las labores o actividades de cuidado o asistencia personal de la persona con discapacidad?", "tipo": "checkbox", "ob": true, "op": ["Presencia de escaleras / falta de rampa", "Desniveles en pisos", "Puertas estrechas", "Pasillos angostos", "Falta de señalización visual o sonora", "Iluminación inadecuada", "Falta de baños / baños no adecuados para el cuidado de personas con discapacidad", "Ausencia de barras de apoyo para los desplazamientos", "Otra"], "col": "55. ¿Qué barreras presenta el lugar donde usted realiza las labores o actividades de cuidado o asistencia personal de la persona con discapacidad?", "sec": 11}, {"k": "q56", "n": 56, "t": "56. ¿Ha efectuado adecuaciones del lugar donde realiza las labores o actividades de cuidado o asistencia personal de la persona con discapacidad?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "56. ¿Ha efectuado adecuaciones del lugar donde realiza las labores o actividades de cuidado o asistencia personal de la persona con discapacidad?", "sec": 11}, {"k": "q57", "n": 57, "t": "57. ¿Qué clase de adecuaciones ha efectuado en el lugar donde realiza las labores o actividades de cuidado o asistencia personal de la persona con discapacidad?", "tipo": "checkbox", "ob": true, "op": ["Accesibilidad al inmueble y a sus zonas comunes (ampliación de espacios, eliminación de desniveles, construcción de rampas)", "Adaptaciones en la vivienda para facilitar desplazamientos y traslados.", "Adaptaciones para facilitar comunicación", "Adaptaciones para prevención de accidentes o autolesiones.", "Adaptaciones en la seguridad de la vivienda (evitar huida de la persona que requiere cuidado o asistencia)"], "col": "57. ¿Qué clase de adecuaciones ha efectuado en el lugar donde realiza las labores o actividades de cuidado o asistencia personal de la persona con discapacidad?", "sec": 11}, {"k": "q58", "n": 58, "t": "58. ¿De dónde provino los recursos para las adecuaciones realizadas en en el lugar donde realiza las labores o actividades de cuidado o asistencia personal?", "tipo": "checkbox", "ob": true, "op": ["Subsidios del estado", "Recursos propios de la familia", "Recursos propios del cuidador o asistente personal", "Donaciones de entidades privadas", "Otros"], "col": "58. ¿De dónde provino los recursos para las adecuaciones realizadas en en el lugar donde realiza las labores o actividades de cuidado o asistencia personal?", "sec": 11}, {"k": "q59", "n": 59, "t": "59. ¿Pertenece usted a algún grupo comunitario o agremiación que realiza labores de cuidado o asistencia personal?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "59. ¿Pertenece usted a algún grupo comunitario o agremiación que realiza labores de cuidado o asistencia personal?", "sec": 11}, {"k": "q60", "n": 60, "t": "60. ¿Cuenta usted con otras redes de apoyo para el cuidado o asistencia de la persona con discapacidad?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "60. ¿Cuenta usted con otras redes de apoyo para el cuidado o asistencia de la persona con discapacidad?", "sec": 11}, {"k": "q61", "n": 61, "t": "61. ¿Cuáles son las otras redes de apoyo con las que usted cuenta para el cuidado o asistencia personal?", "tipo": "checkbox", "ob": true, "op": ["De familiares", "De comunidades o grupos religiosos", "De redes comunitarias o sociales", "Instituciones", "De vecinos y amigos", "Otros"], "col": "61. ¿Cuáles son las otras redes de apoyo con las que usted cuenta para el cuidado o asistencia personal?", "sec": 11}, {"k": "q62", "n": 62, "t": "62. ¿Considera usted si hay efectos positivos de la labor de cuidado o asistencia personal que realiza?", "tipo": "select_unico", "ob": true, "op": ["SI", "NO"], "col": "62. ¿Considera usted si hay efectos positivos de la labor de cuidado o asistencia personal que realiza?", "sec": 12}, {"k": "q63", "n": 63, "t": "63. ¿Cuáles son los efectos positivos de la labor de cuidado o asistencia personal que usted realiza?", "tipo": "checkbox", "ob": true, "op": ["Satisfacción por ayudar a otro", "Beneficios en la salud (emocionales y físicos)", "Beneficios en la economía", "Beneficios en las relaciones sociales", "Otros"], "col": "63. ¿Cuáles son los efectos positivos de la labor de cuidado o asistencia personal que usted realiza?", "sec": 12}, {"k": "q64", "n": 64, "t": "64. ¿Considera usted que hay consecuencias negativas de la labor que realiza de cuidado o asistencia personal?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "64. ¿Considera usted que hay consecuencias negativas de la labor que realiza de cuidado o asistencia personal?", "sec": 12}, {"k": "q65", "n": 65, "t": "65. ¿Cuáles son las consecuencias negativas de la labor de cuidado o asistencia personal que usted realiza?", "tipo": "checkbox", "ob": true, "op": ["Sobrecarga en tareas domésticas", "Dificultades para el desarrollo de su propio proyecto de vida", "Aislamiento", "Problemas económicos", "Abandono del trabajo, reducción de las horas de trabajo pagado", "Sentimientos o sensaciones de no poder afrontar los retos que se presentan en la vida diaria", "Trastornos del estado de ánimo, estrés, frustración, alteraciones del sueño, depresión", "Cansancio físico, deterioro de la salud", "Pérdida de autonomía, reducción de la participación social", "Falta de tiempo para el autocuidado", "Otros"], "col": "65. ¿Cuáles son las consecuencias negativas de la labor de cuidado o asistencia personal que usted realiza?", "sec": 12}, {"k": "q66", "n": 66, "t": "66. ¿Cuántas horas al día usted dedica a actividades de autocuidado, recreación, hobbies, ocio y tiempo libre?", "tipo": "select_unico", "ob": true, "op": ["Menos una hora diaria", "De una a dos horas diarias", "Más de dos horas diarias"], "col": "66. ¿Cuántas horas al día usted dedica a actividades de autocuidado, recreación, hobbies, ocio y tiempo libre?", "sec": 12}, {"k": "q67", "n": 67, "t": "67. ¿Se encuentra usted trabajando actualmente o desarrollando alguna actividad diferente a la labor de cuidado o asistencia personal que le genere ingresos económicos?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "67. ¿Se encuentra usted trabajando actualmente o desarrollando alguna actividad diferente a la labor de cuidado o asistencia personal que le genere ingresos económicos?", "sec": 13}, {"k": "q68", "n": 68, "t": "68. ¿Cuántas horas diarias dedica a esa actividad?", "tipo": "select_unico", "ob": true, "op": ["Entre 1 y 2 horas", "Entre 2 y 4 horas", "Entre 4 y 6 horas", "Más de 6 horas"], "col": "68. ¿Cuántas horas diarias dedica a esa actividad?", "sec": 13}, {"k": "q69", "n": 69, "t": "69. ¿Qué rango de salario mínimo legal mensual vigente - SMLMV, se le ha asignado en la actividad diferente a la labor de cuidado o asistencia personal?", "tipo": "select_unico", "ob": true, "op": ["Sin ingreso", "Menos de 1", "De 1 a 2", "Más de 2 y menos de 4", "4 o más", "No informa"], "col": "69. ¿Qué rango de salario mínimo legal mensual vigente - SMLMV, se le ha asignado en la actividad diferente a la labor de cuidado o asistencia personal?", "sec": 13}, {"k": "q70", "n": 70, "t": "70. ¿Recibe usted alguna remuneración por la labor de cuidado o asistencia personal de la persona con discapacidad?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "70. ¿Recibe usted alguna remuneración por la labor de cuidado o asistencia personal de la persona con discapacidad?", "sec": 13}, {"k": "q71", "n": 71, "t": "71. ¿Cuál es el rango de salario mínimo legal mensual vigente - SMLMV que se le ha asignado en su labor de cuidado o asistencia personal de la persona con discapacidad?", "tipo": "select_unico", "ob": true, "op": ["Menos de 1", "De 1 a 2", "Más de 2 y menos de 4", "4 o más", "No informa"], "col": "71. ¿Cuál es el rango de salario mínimo legal mensual vigente - SMLMV que se le ha asignado en su labor de cuidado o asistencia personal de la persona con discapacidad?", "sec": 13}, {"k": "q72", "n": 72, "t": "72. ¿Por quién ha sido reconocido el salario o remuneración que se le ha asignado en su labor de cuidado o asistencia personal ?", "tipo": "checkbox", "ob": true, "op": ["Familia de la persona que requiere cuidado o apoyo", "Por entidades sin ánimo de lucro", "Por Institución Pública", "Por Institución Privada", "Otra"], "col": "72. ¿Por quién ha sido reconocido el salario o remuneración que se le ha asignado en su labor de cuidado o asistencia personal ?", "sec": 13}, {"k": "q73", "n": 73, "t": "73. ¿Está usted cotizando a un fondo de pensiones?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "73. ¿Está usted cotizando a un fondo de pensiones?", "sec": 13}, {"k": "q74", "n": 74, "t": "74. ¿Está usted cotizando a un fondo de cesantías?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "74. ¿Está usted cotizando a un fondo de cesantías?", "sec": 13}, {"k": "q75", "n": 75, "t": "75. ¿Está usted afiliado a riesgos laborales?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "75. ¿Está usted afiliado a riesgos laborales?", "sec": 13}, {"k": "q76", "n": 76, "t": "76. ¿Cuenta usted con un emprendimiento o la posibilidad de generar ingresos desde casa, alternando la labor de cuidado o asistencia personal de la persona con discapacidad?", "tipo": "radio", "ob": true, "op": ["Sí", "No"], "col": "76. ¿Cuenta usted con un emprendimiento o la posibilidad de generar ingresos desde casa, alternando la labor de cuidado o asistencia personal de la persona con discapacidad?", "sec": 13}, {"k": "q77", "n": 77, "t": "77. ¿Qué tipo de emprendimiento?", "tipo": "select_unico", "ob": true, "op": ["Emprendimiento de alto impacto", "Emprendimiento social", "Emprendimiento de personas en condición de vulnerabilidad", "Intraemprendimientos o emprendimientos corporativos", "Emprendimientos de alto nivel tecnológico", "Emprendimientos culturales", "Emprendimientos verdes", "Emprendimientos solidarios", "Emprendimientos de beneficios e interés colectivo", "Emprendimiento o empresa mujer"], "col": "77. ¿Qué tipo de emprendimiento?", "sec": 13}], "sec": {"1": "DATOS DE LA PERSONA CUIDADORA O ASISTENTE PERSONAL OK", "2": "DATOS DE AUTORECONOCIMIENTO DE LA PERSONA CUIDADORA O ASISTENTE PERSONAL OK", "3": "UBICACIÓN GEOGRÁFICA DE LA PERSONA CUIDADORA O ASISTENTE PERSONAL OK", "4": "NIVEL DE EDUCACIÓN DEL CUIDADOR O ASISTENTE PERSONAL OK", "5": "ADSCRIPCIÓN AL SISBEN DEL HOGAR DE LA PERSONA CUIDADORA O ASISTENTE PERSONAL OK", "6": "CARACTERÍSTICAS POBLACIONALES DE LA PERSONA CUIDADORA O ASISTENTE PERSONAL OK", "7": "SERVICIOS DE SALUD Y ACCESO DE LA PERSONA CUIDADORA O ASISTENTE PERSONAL", "8": "FORMACIÓN ESPECÍFICA EN ACTIVIDADES DE CUIDADO POR PARTE DE LA PERSONA CUIDADORA O ASISTENTE PERSONAL OK", "9": "BENEFICIOS SOCIALES CON LOS QUE CUENTA LA PERSONA CUIDADORA O ASISTENTE PERSONAL OK", "10": "CARACTERÍSTICAS DE LA VIVIENDA DEL HOGAR DE LA PERSONA CUIDADORA O ASISTENTE PERSONAL OK", "11": "INFORMACIÓN SOBRE LA DINÁMICA DEL CUIDADO", "12": "FACTORES PERSONALES Y DEL ENTORNO RELACIONADOS CON EL ROL DE CUIDADOR O ASISTENTE PERSONAL OK", "13": "RECONOCIMIENTO DE LA ACTIVIDAD DE CUIDADO O ASISTENCIA PERSONAL OK"}, "cond": {"26": [25, "Sí"], "29": [28, "No"], "37": [35, "No"], "39": [38, "Sí"], "41": [40, "Sí"], "46": [45, "No existe parentesco"], "52": [51, "Sí"], "55": [54, "Sí"], "57": [56, "Sí"], "58": [56, "Sí"], "61": [60, "Sí"], "63": [62, "SI"], "65": [64, "Sí"], "68": [67, "Sí"], "69": [67, "Sí"], "71": [70, "Sí"], "72": [70, "Sí"], "77": [76, "Sí"]}};

  var ALL = RAW.c.concat(RAW.q);
  var BY_KEY = {};
  var BY_NUM = {};
  ALL.forEach(function (item) {
    BY_KEY[item.k] = item;
    if (item.n > 0) BY_NUM[item.n] = item;
  });

  function normHeader(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function normText(s) {
    return normHeader(s)
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Alias normalizados para empatar textos equivalentes entre index.html y SISPRO
  var VALUE_ALIASES = {
    cc: ['cc', 'cedula de ciudadania', 'cedula ciudadania', 'c c'],
    ti: ['ti', 'tarjeta de identidad', 't i'],
    rc: ['rc', 'registro civil', 'r c'],
    ce: ['ce', 'cedula de extranjeria', 'cedula extranjeria', 'c e'],
    pa: ['pa', 'pasaporte'],
    ppt: ['ppt', 'permiso por proteccion temporal', 'permiso proteccion temporal', 'permiso por proteccion temporal ppt'],
    pep: ['pep', 'permiso especial de permanencia', 'permiso especial permanencia', 'permiso especial de permanencia pep'],
    si: ['si', 's', 'yes', 'true', '1'],
    no: ['no', 'n', 'false', '0'],
    estrato1: ['estrato 1', '1', 'uno'],
    estrato2: ['estrato 2', '2', 'dos'],
    estrato3: ['estrato 3', '3', 'tres'],
    estrato4: ['estrato 4', '4', 'cuatro'],
    estrato5: ['estrato 5', '5', 'cinco'],
    estrato6: ['estrato 6', '6', 'seis'],
    hombre: ['hombre', 'masculino', 'm'],
    mujer: ['mujer', 'femenino', 'f'],
    intersexual: ['indeterminado o intersexual', 'intersexual', 'indeterminado']
  };

  var ALIAS_LOOKUP = {};
  Object.keys(VALUE_ALIASES).forEach(function (group) {
    VALUE_ALIASES[group].forEach(function (term) {
      ALIAS_LOOKUP[term] = group;
    });
  });

  function getAliasCandidates(rawValue) {
    var n = normText(rawValue);
    var out = [n];
    var g = ALIAS_LOOKUP[n];
    if (g && VALUE_ALIASES[g]) {
      VALUE_ALIASES[g].forEach(function (alt) {
        if (out.indexOf(alt) === -1) out.push(alt);
      });
    }
    return out;
  }

  function isBooleanYes(val) {
    var n = normText(val);
    return n === 'si' || n === 's' || n === 'yes' || n === 'true';
  }

  function isBooleanNo(val) {
    var n = normText(val);
    return n === 'no' || n === 'n' || n === 'false';
  }

  function valuesMatchAlias(a, b) {
    var na = normText(a);
    var nb = normText(b);
    if (!na || !nb) return false;
    if (na === nb) return true;
    var ga = ALIAS_LOOKUP[na];
    var gb = ALIAS_LOOKUP[nb];
    return !!(ga && gb && ga === gb);
  }

  /**
   * Separa respuestas de seleccion multiple (checkbox) aunque el texto de las
   * opciones contenga comas internas (ej. Q39, Q48, Q65).
   */
  function parseMultiAnswer(rawValue, optionsList) {
    if (Array.isArray(rawValue)) {
      return rawValue.map(function (v) { return String(v || '').trim(); }).filter(Boolean);
    }
    var text = String(rawValue === undefined || rawValue === null ? '' : rawValue).trim();
    if (!text) return [];

    var opts = Array.isArray(optionsList) ? optionsList.slice() : [];
    if (!opts.length) {
      return text.split(/\s*,\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
    }

    // Trabajamos sobre una copia normalizada (respetando espacios como delimitadores)
    var work = ' ' + normText(text) + ' ';
    var matched = [];

    // Ordenar opciones de mayor a menor longitud normalizada para evitar falsas subcadenas
    var indexedOpts = opts.map(function (o, idx) {
      return { raw: o, norm: normText(o), idx: idx };
    }).filter(function (o) { return o.norm.length > 0; });

    indexedOpts.sort(function (a, b) {
      return b.norm.length - a.norm.length;
    });

    indexedOpts.forEach(function (opt) {
      var needle = ' ' + opt.norm + ' ';
      var pos = work.indexOf(needle);
      if (pos !== -1) {
        matched.push(opt.raw);
        // Reemplazar la coincidencia por un separador para que no vuelva a coincidir
        while (pos !== -1) {
          work = work.slice(0, pos) + ' __SEP__ ' + work.slice(pos + needle.length);
          pos = work.indexOf(needle);
        }
      }
    });

    // Revisar si quedo texto sin coincidir (por ejemplo "Otro" o texto editado manualmente)
    var remainder = work.split('__SEP__')
      .map(function (s) { return s.replace(/\s+/g, ' ').trim(); })
      .filter(Boolean);

    if (remainder.length > 0) {
      // Tambien intentar coincidencia exacta en el texto crudo dividido por comas
      var remJoined = remainder.join(' ');
      if (remJoined) {
        // Si ya tenemos todas las opciones reconocidas y el resto es ruido de puntuacion, ignorar
        var cleanRem = normText(remJoined);
        if (cleanRem && cleanRem !== 'y' && cleanRem !== 'o') {
          // Intentar separar por coma solo el texto no reconocido (sobre el original si no hubo matches)
          if (matched.length === 0) {
            text.split(/\s*,\s*/).forEach(function (piece) {
              var p = piece.trim();
              if (p) matched.push(p);
            });
          } else {
            remainder.forEach(function (piece) {
              if (piece && normText(piece).length > 1) matched.push(piece);
            });
          }
        }
      }
    }

    // Preservar el orden en que aparecian en el listado de opciones (y al final extras)
    var orderMap = {};
    opts.forEach(function (o, i) { orderMap[o] = i; });
    matched.sort(function (a, b) {
      var ia = orderMap[a] !== undefined ? orderMap[a] : 9999;
      var ib = orderMap[b] !== undefined ? orderMap[b] : 9999;
      return ia - ib;
    });

    // Deduplicar manteniendo orden
    var seen = {};
    return matched.filter(function (item) {
      var key = normText(item);
      if (!key || seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  function isConditionalVisible(item, byKey) {
    if (!item || !item.n || !RAW.cond[item.n]) return true;
    var pair = RAW.cond[item.n];
    var parent = BY_NUM[pair[0]];
    if (!parent) return true;
    if (!isConditionalVisible(parent, byKey)) return false;
    var pVal = byKey[parent.k];
    if (pVal === undefined || pVal === null || String(pVal).trim() === '') return false;
    return valuesMatchAlias(pVal, pair[1]);
  }

  function findValueInFila(fila, item) {
    if (!fila || typeof fila !== 'object') return undefined;
    // 1. Coincidencia exacta por col
    if (fila[item.col] !== undefined) return fila[item.col];
    // 2. Coincidencia exacta por titulo t
    if (fila[item.t] !== undefined) return fila[item.t];
    // 3. Coincidencia normalizada por col o titulo
    var normCol = normHeader(item.col);
    var normTitle = normHeader(item.t);
    var keys = Object.keys(fila);
    for (var i = 0; i < keys.length; i++) {
      var nk = normHeader(keys[i]);
      if (nk === normCol || nk === normTitle) {
        return fila[keys[i]];
      }
    }
    // 4. Coincidencia por numero inicial de pregunta (ej. "13. ...")
    if (item.n > 0) {
      var prefixRx = new RegExp('^' + item.n + '\\s*[.\\-\\)]');
      for (var j = 0; j < keys.length; j++) {
        if (prefixRx.test(String(keys[j]).trim())) {
          return fila[keys[j]];
        }
      }
    }
    return undefined;
  }

  function normalizeDateValue(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    // DD/MM/YYYY -> mantener DD/MM/YYYY
    var m1 = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m1) {
      return m1[1].padStart(2, '0') + '/' + m1[2].padStart(2, '0') + '/' + m1[3];
    }
    // YYYY-MM-DD -> convertir a DD/MM/YYYY
    var m2 = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m2) {
      return m2[3].padStart(2, '0') + '/' + m2[2].padStart(2, '0') + '/' + m2[1];
    }
    return s;
  }

  function extractRecordAnswers(record) {
    var src = record || {};
    var fila = src.fila && typeof src.fila === 'object' ? src.fila : src;
    var byKey = {};

    ALL.forEach(function (item) {
      var val = findValueInFila(fila, item);
      if (val === undefined || val === null) return;
      if (Array.isArray(val)) {
        if (val.length) byKey[item.k] = val.join(', ');
        return;
      }
      var str = String(val).trim();
      if (!str) return;
      if (item.tipo === 'fecha') str = normalizeDateValue(str);
      byKey[item.k] = str;
    });

    var resumen = src.resumen || {
      pcdNombre: byKey.c0 || '',
      pcdTipoDoc: byKey.c1 || '',
      pcdNumDoc: byKey.c2 || '',
      cuidNombre: byKey.c3 || '',
      cuidTipoDoc: byKey.c4 || '',
      cuidNumDoc: byKey.c5 || '',
      fechaInicioCuidado: byKey.c6 || ''
    };

    var docs = [];
    if (Array.isArray(src.docs)) {
      docs = src.docs;
    } else if (fila && typeof fila === 'object') {
      Object.keys(fila).forEach(function (k) {
        if (normHeader(k).indexOf('doc - ') === 0) {
          var txt = String(fila[k] || '');
          var urls = txt.match(/https:\/\/drive\.google\.com\/[^\s,;)]+/g) || [];
          if (txt.trim() || urls.length) {
            docs.push({ col: k, texto: txt, urls: urls });
          }
        }
      });
    }

    return {
      byKey: byKey,
      resumen: resumen,
      docs: docs,
      meta: {
        id: src.id || '',
        rowIndex: src.rowIndex,
        fecha: src.fecha || src.createdAt || '',
        ruta: src.ruta || '',
        carpetaUrl: src.carpetaUrl || src.folderUrl || '',
        estadoDocs: src.estadoDocs || '',
        estadoSispro: src.estadoSispro || 'Pendiente',
        fechaSispro: src.fechaSispro || '',
        notaSispro: src.notaSispro || ''
      }
    };
  }

  global.SISPRO_SCHEMA = {
    defaultUrl: RAW.defaultUrl,
    c: RAW.c,
    q: RAW.q,
    all: ALL,
    byKey: BY_KEY,
    byNum: BY_NUM,
    sec: RAW.sec,
    cond: RAW.cond,
    normHeader: normHeader,
    normText: normText,
    VALUE_ALIASES: VALUE_ALIASES,
    getAliasCandidates: getAliasCandidates,
    valuesMatchAlias: valuesMatchAlias,
    isBooleanYes: isBooleanYes,
    isBooleanNo: isBooleanNo,
    parseMultiAnswer: parseMultiAnswer,
    isConditionalVisible: isConditionalVisible,
    extractRecordAnswers: extractRecordAnswers
  };
})(typeof window !== 'undefined' ? window : globalThis);
