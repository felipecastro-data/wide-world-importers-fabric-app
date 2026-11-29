CREATE TABLE [app].[sales_by_state] (
    [StateProvince]  VARCHAR (100)   NOT NULL,
    [Country]        VARCHAR (60)    NOT NULL,
    [SalesTerritory] VARCHAR (50)    NOT NULL,
    [Revenue]        DECIMAL (19, 2) NOT NULL,
    [Profit]         DECIMAL (19, 2) NOT NULL,
    [Units]          BIGINT          NOT NULL,
    [Customers]      BIGINT          NOT NULL
);


GO

ALTER TABLE [app].[sales_by_state]
    ADD CONSTRAINT [PK_sales_by_state] PRIMARY KEY NONCLUSTERED ([StateProvince] ASC) NOT ENFORCED;


GO