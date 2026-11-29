CREATE TABLE [app].[sales_by_segment] (
    [SegmentType] VARCHAR (20)    NOT NULL,
    [Segment]     VARCHAR (50)    NOT NULL,
    [Revenue]     DECIMAL (19, 2) NOT NULL,
    [Profit]      DECIMAL (19, 2) NOT NULL,
    [Customers]   BIGINT          NOT NULL
);


GO

ALTER TABLE [app].[sales_by_segment]
    ADD CONSTRAINT [PK_sales_by_segment] PRIMARY KEY NONCLUSTERED ([SegmentType] ASC, [Segment] ASC) NOT ENFORCED;


GO