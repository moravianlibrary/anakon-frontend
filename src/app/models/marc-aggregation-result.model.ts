export interface AggregationBucket {
    key: string;
    docCount: number;
    subBuckets?: AggregationBucket[];
}

export interface AggregationResult {
    key: string;
    buckets: AggregationBucket[];
}