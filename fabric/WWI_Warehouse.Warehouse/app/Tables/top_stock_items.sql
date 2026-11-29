CREATE TABLE [app].[top_stock_items] (
    [WWIStockItemID] INT             NOT NULL,
    [StockItem]      VARCHAR (100)   NOT NULL,
    [Brand]          VARCHAR (50)    NOT NULL,
    [Color]          VARCHAR (20)    NOT NULL,
    [IsChillerStock] BIT             NOT NULL,
    [Units]          BIGINT          NOT NULL,
    [Revenue]        DECIMAL (19, 2) NOT NULL,
    [Profit]         DECIMAL (19, 2) NOT NULL,
    [UnitsRank]      INT             NOT NULL
);


GO

ALTER TABLE [app].[top_stock_items]
    ADD CONSTRAINT [PK_top_stock_items] PRIMARY KEY NONCLUSTERED ([WWIStockItemID] ASC) NOT ENFORCED;


GO