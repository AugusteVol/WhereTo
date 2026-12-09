# WhereTo

Nuoroda: whereto-ftfuhpb3abgegrgj.austriaeast-01.azurewebsites.net

## Paleidimas

```
cd WhereTo
dotnet build
dotnet run
```

Pirmo paleidimo metu automatiškai sukuriamas `whereto.db` ir lentelės.
Pavyzdiniai duomenys sukuriami tik `Development` aplinkoje.

## Autentifikacija

`POST /api/accounts/login` grąžina trumpai galiojantį access tokeną JSON atsakyme
ir nustato `HttpOnly`, `SameSite=Strict` refresh slapuką. Naršyklėje access tokenas 
laikomas tik atmintyje.

## Reikalavimai

.NET 10 SDK.

Plėtinys **SQLite Viewer** - lengvesnei duomenų bazės peržiūrai.

## Duomenų atstatymas

Ištrinti .db failą ir vėl paleisti programą iš naujo su dotnet build, tada dotnet run.
