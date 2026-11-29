CREATE TABLE [app].[sales_daily] (
    [SaleDate] DATE            NOT NULL,
    [Revenue]  DECIMAL (19, 2) NOT NULL,
    [Profit]   DECIMAL (19, 2) NOT NULL,
    [Units]    BIGINT          NOT NULL,
    [Orders]   BIGINT          NOT NULL
);


GO

ALTER TABLE [app].[sales_daily]
    ADD CONSTRAINT [PK_sales_daily] PRIMARY KEY NONCLUSTERED ([SaleDate] ASC) NOT ENFORCED;


GO