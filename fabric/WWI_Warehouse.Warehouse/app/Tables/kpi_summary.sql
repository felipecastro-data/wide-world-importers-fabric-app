CREATE TABLE [app].[kpi_summary] (
    [KpiId]         INT             NOT NULL,
    [Revenue]       DECIMAL (19, 2) NOT NULL,
    [Profit]        DECIMAL (19, 2) NOT NULL,
    [Tax]           DECIMAL (19, 2) NOT NULL,
    [Units]         BIGINT          NOT NULL,
    [Orders]        BIGINT          NOT NULL,
    [Customers]     BIGINT          NOT NULL,
    [StockItems]    BIGINT          NOT NULL,
    [Salespeople]   BIGINT          NOT NULL,
    [SaleLines]     BIGINT          NOT NULL,
    [FirstSaleDate] DATE            NOT NULL,
    [LastSaleDate]  DATE            NOT NULL,
    [RefreshedAt]   DATETIME2 (0)   NOT NULL
);


GO

ALTER TABLE [app].[kpi_summary]
    ADD CONSTRAINT [PK_kpi_summary] PRIMARY KEY NONCLUSTERED ([KpiId] ASC) NOT ENFORCED;


GO